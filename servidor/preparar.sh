#!/bin/bash
# Sonar Breach: preparación única en Google Cloud. Se corre UNA vez en Cloud Shell:
#   git clone https://github.com/chuckgarcia/sonar-breach && bash sonar-breach/servidor/preparar.sh
# Crea un proyecto aparte con: Cloud Run (1 servidor como máximo), Firestore con borrado automático,
# permisos mínimos, acceso de GitHub sin llaves y una alerta de presupuesto. Se puede volver a correr.
set -euo pipefail
REPO=chuckgarcia/sonar-breach; REGION=us-central1; SERVICIO=sonar-breach; AR=sonar; CORRE=sb-servidor; SUBE=sb-despliegue
existe(){ "$@" >/dev/null 2>&1; }; paso(){ echo; echo "==> $*"; }
# una cuenta de servicio recién creada tarda unos segundos en existir para los permisos
insiste(){ local n; for n in 1 2 3 4 5 6; do "$@" >/dev/null 2>/tmp/sb-error && return 0; sleep 8; done; cat /tmp/sb-error; return 1; }

paso "Proyecto"
P=${1:-$(gcloud projects list --filter='name="Sonar Breach" AND lifecycleState=ACTIVE' --format='value(projectId)' | head -1)}
if [ -z "$P" ]; then P=sonar-breach-$(openssl rand -hex 3); gcloud projects create "$P" --name="Sonar Breach"; fi
echo "Proyecto: $P"
CUENTA=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' 2>/dev/null | sed 's#billingAccounts/##' || true)
if [ -z "$CUENTA" ]; then
  mapfile -t C < <(gcloud billing accounts list --filter=open=true --format='value(name.basename())')
  if [ ${#C[@]} -eq 1 ]; then CUENTA=${C[0]}; else gcloud billing accounts list --filter=open=true; read -rp "Pega el ACCOUNT_ID que quieres usar: " CUENTA; fi
  gcloud billing projects link "$P" --billing-account "$CUENTA" >/dev/null
fi
NUM=$(gcloud projects describe "$P" --format='value(projectNumber)')
sa(){ echo "$1@$P.iam.gserviceaccount.com"; }

paso "Servicios"
gcloud services enable run.googleapis.com firestore.googleapis.com artifactregistry.googleapis.com iam.googleapis.com \
  iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com billingbudgets.googleapis.com --project "$P"

paso "Base de datos (Firestore) con borrado automático"
existe gcloud firestore databases describe --database='(default)' --project "$P" || insiste gcloud firestore databases create --location=$REGION --type=firestore-native --project "$P"
# recién activada la API, estos permisos tardan un poco en llegar
insiste gcloud firestore fields ttls update expira --collection-group=salas --enable-ttl --async --project "$P" --quiet
insiste gcloud firestore indexes fields update datos --collection-group=salas --disable-indexes --async --project "$P" --quiet

paso "Cuentas de servicio con permisos mínimos"
for a in $CORRE $SUBE; do existe gcloud iam service-accounts describe "$(sa $a)" --project "$P" || gcloud iam service-accounts create $a --display-name="Sonar Breach: $a" --project "$P"; done
insiste gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$(sa $CORRE)" --role=roles/datastore.user --condition=None
insiste gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$(sa $SUBE)" --role=roles/run.developer --condition=None
insiste gcloud iam service-accounts add-iam-policy-binding "$(sa $CORRE)" --member="serviceAccount:$(sa $SUBE)" --role=roles/iam.serviceAccountUser --project "$P"

paso "Imágenes del servidor (se conservan las 2 más recientes)"
existe gcloud artifacts repositories describe $AR --location $REGION --project "$P" || gcloud artifacts repositories create $AR --repository-format=docker --location $REGION --project "$P"
insiste gcloud artifacts repositories add-iam-policy-binding $AR --location $REGION --member="serviceAccount:$(sa $SUBE)" --role=roles/artifactregistry.writer --project "$P"
cat > /tmp/sb-limpieza.json <<'J'
[{"name":"conservar-2","action":{"type":"Keep"},"mostRecentVersions":{"keepCount":2}},
 {"name":"borrar-viejas","action":{"type":"Delete"},"condition":{"tagState":"any","olderThan":"1d"}}]
J
gcloud artifacts repositories set-cleanup-policies $AR --location $REGION --policy /tmp/sb-limpieza.json --no-dry-run --project "$P" >/dev/null || echo "   (No se pudo poner la limpieza de imágenes)"

paso "Servicio en Cloud Run (página de muestra; GitHub sube el juego después)"
existe gcloud run services describe $SERVICIO --region $REGION --project "$P" || insiste gcloud run deploy $SERVICIO --image us-docker.pkg.dev/cloudrun/container/hello --region $REGION --allow-unauthenticated \
  --service-account "$(sa $CORRE)" --max-instances 1 --min-instances 0 --memory 512Mi --cpu 1 --project "$P" --quiet

paso "Acceso de GitHub sin llaves (solo la rama main de $REPO)"
existe gcloud iam workload-identity-pools describe github --location global --project "$P" || gcloud iam workload-identity-pools create github --location global --display-name=GitHub --project "$P"
existe gcloud iam workload-identity-pools providers describe github --location global --workload-identity-pool github --project "$P" || \
  insiste gcloud iam workload-identity-pools providers create-oidc github --location global --workload-identity-pool github --project "$P" \
    --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping=google.subject=assertion.sub,attribute.repository=assertion.repository \
    --attribute-condition="assertion.repository=='$REPO' && assertion.ref=='refs/heads/main'"
insiste gcloud iam service-accounts add-iam-policy-binding "$(sa $SUBE)" --role=roles/iam.workloadIdentityUser --project "$P" \
  --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"

paso "Alerta de presupuesto (avisa por correo; no detiene el gasto)"
MON=$(gcloud billing accounts describe "$CUENTA" --format='value(currencyCode)'); [ "$MON" = USD ] && TOPE=1 || TOPE=20
gcloud billing budgets list --billing-account "$CUENTA" --billing-project "$P" --format='value(displayName)' 2>/dev/null | grep -qx "Sonar Breach" || \
  gcloud billing budgets create --billing-account "$CUENTA" --billing-project "$P" --display-name "Sonar Breach" --budget-amount "${PRESUPUESTO:-$TOPE}$MON" --filter-projects "projects/$P" \
    --threshold-rule percent=0.5 --threshold-rule percent=1.0 >/dev/null || echo "   (No se pudo crear: hazla en Facturación → Presupuestos y alertas)"

cat <<FIN

==================== LISTO ====================
Copia este bloque y pásaselo a Claude (nada de esto es secreto):

PROYECTO=$P
NUMERO=$NUM
================================================
FIN
