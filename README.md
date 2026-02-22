# Video Prompt Generator for Affiliate Marketing

Hệ thống tự động tạo prompts và kịch bản video cho affiliate marketing trên TikTok Shop, Facebook Reels/Ads, và Shopee Video.

## Features

- **Product Management**: Quản lý danh sách sản phẩm affiliate
- **Template System**: Quản lý templates cho prompts/kịch bản theo platform
- **LLM Integration**: Tự động tạo kịch bản video với OpenAI GPT-4 / Anthropic Claude
- **Video Generation**: Tích hợp HeyGen API để tạo avatar videos
- **Batch Processing**: Xử lý hàng loạt sản phẩm
- **Auto Publishing**: Tự động đăng video lên các platforms
- **Analytics Dashboard**: Theo dõi performance của videos

## Tech Stack

- **Frontend**: React + Vite + Tailwind + React Router + Zustand
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **Queue**: BullMQ + Redis
- **LLM**: OpenAI GPT-4 / Anthropic Claude API
- **Video AI**: HeyGen API

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose

### Installation

1. Clone repository
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
3. Start services:
   ```bash
   docker-compose up -d
   ```
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start development servers:
   ```bash
   # Terminal 1 - Backend
   npm run dev:backend

   # Terminal 2 - Frontend
   npm run dev:frontend
   ```

## Project Structure

```
video-prompt-gen/
├── frontend/           # React frontend
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── store/
│       └── styles/
├── backend/            # Node.js backend
│   └── src/
│       ├── routes/
│       ├── services/
│       ├── models/
│       ├── middleware/
│       └── utils/
├── docker-compose.yml
└── .env.example
```

## License

MIT
