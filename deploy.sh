#!/bin/bash

# ==========================================
# Health & Weather Diary Deployment Script
# ==========================================

# 1. 基本設定
PROJECT_ID="healthdialy-a"
REGION="asia-northeast1"
REPO_NAME="healthdiary-repo"
IMAGE_NAME="health-diary-app"
SERVICE_NAME="health-diary"

echo "Using Project ID: $PROJECT_ID"
echo "Region: $REGION"

# 2. プロジェクトの設定
gcloud config set project $PROJECT_ID

# 3. 必要なAPIの有効化
echo "Enabling necessary Google Cloud APIs..."
gcloud services enable \
    run.googleapis.com \
    artifactregistry.googleapis.com \
    firestore.googleapis.com \
    aiplatform.googleapis.com \
    cloudbuild.googleapis.com

# 4. Artifact Registry リポジトリの作成 (存在しない場合)
echo "Ensuring Artifact Registry repository exists..."
gcloud artifacts repositories create $REPO_NAME \
    --repository-format=docker \
    --location=$REGION \
    --description="Registry for Health Diary App" \
    2>/dev/null || echo "Repository already exists."

# 5. コンテナイメージのビルドとプッシュ
echo "Building and pushing container image..."
IMAGE_URL="$REGION-docker.pkg.dev/$PROJECT_ID/$REPO_NAME/$IMAGE_NAME:latest"

gcloud builds submit --tag $IMAGE_URL .

# 6. Cloud Run へのデプロイ
echo "Deploying to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
    --image $IMAGE_URL \
    --platform managed \
    --region $REGION \
    --allow-unauthenticated \
    --set-env-vars="NODE_ENV=production,GOOGLE_CLOUD_PROJECT=$PROJECT_ID"

echo "--------------------------------------------------"
echo " Deployment Completed!"
echo "--------------------------------------------------"
echo " アプリが公開されました！上記のURLからアクセスしてください。"
