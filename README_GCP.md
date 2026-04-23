# Google Cloud Platform (GCP) 導入ガイド

このドキュメントでは、Health & Weather Diary を GCP Cloud Run にデプロイし、本番環境として運用するための手順を解説します。

## 1. 事前準備

- **Google Cloud プロジェクト**: `healthdialy-a` が作成されていることを確認してください。
- **Google Cloud SDK (gcloud)**: ローカルPCにインストールされ、`gcloud auth login` でログイン済みであることを確認してください。

## 2. Firestore の準備

1. GCP コンソールで **Firestore** にアクセスします。
2. **[データベースの作成]** をクリックします。
3. モードは **[ネイティブ モード]** を選択してください。
4. リージョンは **[asia-northeast1 (Tokyo)]** を選択して作成を完了します。

## 3. Secret Manager で API キーを登録

Gemini AI を使用するために、APIキーを安全な場所に保存します。

1. **Secret Manager** にアクセスします。
2. **[シークレットを作成]** をクリックします。
3. 名前に `GEMINI_API_KEY` と入力します。
4. シークレットの値に、取得した Gemini API キーを貼り付けます。
5. 作成をクリックします。

## 4. 権限（IAM）の設定

Cloud Run が Firestore や Secret Manager にアクセスできるように権限を付与します。

1. **IAM と管理** にアクセスします。
2. `[PROJECT_NUMBER]-compute@developer.gserviceaccount.com` という形式の名前（デフォルトのコンピュート サービス アカウント）を探します。
3. 編集ボタンを押し、以下のロールを追加します：
    - **Cloud Datastore ユーザー** (Firestoreへのアクセス)
    - **シークレット マネージャーのアクセサー** (APIキーへのアクセス)

## 5. デプロイの実行

プロジェクトのルートディレクトリで以下のコマンドを実行します：

```bash
chmod +x deploy.sh
./deploy.sh
```

スクリプトが完了すると、`https://健康診断-xxxxx.a.run.app` のような URL が発行されます。

## 6. 初期ユーザーの発行

アプリにログインするための最初の ID を作成します。

1. `scripts/init_user.js` を開き、必要に応じて情報を書き換えます。
2. ローカルで実行するか、GCP コンソールの Firestore から直接 `users` コレクションにドキュメントを追加してください。
    - **コレクション名**: `users`
    - **ドキュメントID**: `HD-1001`
    - **フィールド**: `name` (string): "テスト利用者"

---
これでアプリが利用可能になります！
