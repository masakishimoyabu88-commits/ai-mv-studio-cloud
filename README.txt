AI MV Studio - Cloud Sync prototype

必要:
- Node.js 20+
- OpenAI API key（API利用料が別途発生）
- インターネット接続

起動:
  npm install
  # Linux/macOS
  export OPENAI_API_KEY="your-key"
  npm start
  # Windows PowerShell
  $env:OPENAI_API_KEY="your-key"
  npm start

APIは http://localhost:3000 で待受け、POST /api/align を提供します。
HTMLを同一オリジンで配信するか、Webサーバーのリバースプロキシで /api/align をNodeサーバーへ転送してください。
HTMLを file:// で直接開くだけではAPIに接続できません。APIキーをHTMLへ書かないでください。

試作版は24MB以下の音声を想定します。Whisperの単語タイムスタンプと入力歌詞を文字列照合する簡易方式です。
歌唱・長音・コーラス・歌詞の表記ゆれで一致しない箇所は仮配置となり、確認・修正が必要です。
本番運用前に、現行APIの対応状況と音声データの取り扱いを確認してください。
