# 🎹 Keyboard Bilingual

![GitHub last commit](https://img.shields.io/github/last-commit/Paramvir12121/Keyboard_Bilingual)
![GitHub repo size](https://img.shields.io/github/repo-size/Paramvir12121/Keyboard_Bilingual)
![Website](https://img.shields.io/website?url=https%3A%2F%2Flearn-colemak.vercel.app)

## 📖 Overview

Keyboard Bilingual is an interactive web application designed to help users learn and practice alternative keyboard layouts. Whether you're looking to increase typing speed, reduce finger strain, or simply explore more ergonomic typing methods, this platform provides a comprehensive learning experience.

The application offers structured lessons, real-time feedback, and progress tracking to make the transition to a new keyboard layout as smooth as possible. Users can create accounts to save their progress and practice across multiple devices.

**Live Demo:** ([keyboardbilingual.com](https://keyboardbilingual.com/))

## 🏗️ Architecture

### Frontend
- React-based single-page application
- Vite for fast development and optimized production builds
- State management with React Context API and hooks
- Interactive typing interface with real-time feedback
- User authentication and profile management
- Responsive design for desktop and mobile devices

### Backend
- Flask RESTful API with Flask-RESTX for documentation
- AWS Cognito for secure user authentication
- PostgreSQL database (hosted on Supabase)
- Session management via Flask-Session
- Stripe integration for payments, switched off because everything is free (`PREMIUM_FOR_SALE`)

### Database Schema
The application uses a relational database with the following key models:

- **User**: Stores user information and authentication details
- **Lesson**: Contains typing lessons with associated metadata
- **UserLesson**: Tracks user progress on specific lessons
- **StoryProgress**: Where a user stopped in a story
- **PracticeResult**: Results of switch training, weak keys and stories
- **Setting**: Stores user preferences and application settings
- **Payment**: Records user payment transactions

## ✨ Features

- **Interactive Typing Lessons** - Progress through structured lessons tailored to your chosen keyboard layout
- **Switch Training** - Go back and forth between your new layout and your old one, and see how much a switch slows you down
- **Weak Keys** - Words made of the keys you missed most lately
- **Stories** - Type 17 classics, from The Gift of the Magi to Dracula, and go on from any browser
- **Word Puzzles** - Find words from the fingers that type them, or from a few letters
- **Goals** - The first login asks what you want: learn a new layout, type in another language, or type faster on the keyboard you have. Questions, lessons and stats follow from it, and Settings can change it
- **Placement Test** - Up to a minute of typing finds the lesson to start with, or the speed you start at; it can be skipped
- **Capitals, Numbers, Punctuation and Letter Groups** - Lessons after the three rows, on every layout
- **Advice Before Each Lesson** - Drawn hands show which finger presses which key, with a tip for the lesson. Can be turned off in Settings
- **New Keys First** - Before a lesson with new keys, each one is shown with its finger and pressed a few times
- **Mastered Lessons** - A lesson is mastered at your accuracy goal; after many mistakes, the results suggest what to practice
- **Mindful Lessons** - Calm texts to type slowly, with attention to breath, posture and each finger, for every layout
- **Real-time Feedback** - Get immediate feedback on typing accuracy and speed
- **Progress Tracking** - Monitor your improvement over time with detailed statistics
- **User Accounts** - Save your progress and continue your learning journey across devices
- **Multiple Layout Options** - Choose from several alternative keyboard layouts to learn
- **Customizable Settings** - Adjust the learning experience to match your preferences
- **Error Analysis** - Identify problematic keys and receive targeted practice

## ⌨️ Supported Keyboard Layouts

### Dvorak Simplified Keyboard
- Designed to increase typing speed and reduce finger movement compared to QWERTY
- Available in two-handed and single-handed variants
- Optimized for English language typing efficiency

### Colemak Keyboard Layout
- Modern alternative to QWERTY that's easier to learn than Dvorak
- Keeps many common shortcut keys in the same position as QWERTY
- Designed for efficient and comfortable typing experience
- Places 74% of keystrokes on the home row

### Colemak DH
- Colemak with D and H moved, so the index fingers reach sideways less
- Uses the standard arrangement for ANSI keyboards, with Z in the middle of the bottom row

### Workman
- Designed to minimize finger travel distance

### QWERTY
- The same lessons, for learning to touch type on the layout you already have

## 🚀 Deployment

### Infrastructure as Code with Terraform
Terraform manages keyboardbilingual.com on Google Cloud Run: the backend, the website, and the job that updates the database. The files are in [`terraform/gcp-cloud-run`](terraform/gcp-cloud-run/README.md), and `./deploy.sh` runs them.

### Deployment Architecture
The application is deployed with the following architecture:
1. **Frontend**: Containerized React application served via Cloud Run
2. **Backend**: Containerized Flask API deployed on Cloud Run
3. **Database**: PostgreSQL database hosted on Supabase
4. **Authentication**: AWS Cognito for user management
5. **CORS Configuration**: Secure cross-origin resource sharing between services

### Where the Site Runs
| Address | Served by | Published when |
|---|---|---|
| keyboardbilingual.com | Cloud Run, `frontend-service` | you run `./deploy.sh` |
| api.keyboardbilingual.com | Cloud Run, `backend-service` | you run `./deploy.sh` |
| learn-colemak.vercel.app | Vercel, from the `frontend` folder | `main` changes |

Both websites use the same backend, so run `./deploy.sh` right after merging a change to `main` that needs a new backend. `frontend/vercel.json` passes `/api/*` on to the backend, so that the login cookie belongs to the site's own domain; browsers such as Safari block it otherwise. On Cloud Run, `VITE_API_URL` has to be `https://api.keyboardbilingual.com` for the same reason.

### Deploying a New Version
Vercel does it by itself. For keyboardbilingual.com, open [Google Cloud Shell](https://shell.cloud.google.com), which has all the tools and your login, and run:

```bash
git clone https://github.com/Paramvir12121/Keyboard_Bilingual.git   # only the first time
cd Keyboard_Bilingual && git pull
./deploy.sh
```

It shows what will change and asks before doing it. Then Terraform builds the images that have changed, updates the database, and switches the backend and the website over, in that order. If a step fails, everything after it stays as it was. No `.env` or other local file is needed.

`./destroy.sh` takes keyboardbilingual.com and the backend offline again, after asking. The database, the logins and the secrets stay, so `./deploy.sh` can bring everything back. learn-colemak.vercel.app can't log anyone in while the backend is gone.

If the tools or the login for Google Cloud are missing, `./deploy.sh` says so and offers to update only the database, with the address from `backend/.env` or one that you paste. `./deploy.sh --no-gcp` does that on purpose. The backend and keyboardbilingual.com are not updated then.

[terraform/gcp-cloud-run/README.md](terraform/gcp-cloud-run/README.md) explains how to change a password or setting and how to go back to an older version.

## 🛠️ Local Development

### Prerequisites
- Node.js 24
- Python 3.12+
- Docker and Docker Compose (optional)

### Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Create the tables and lessons
python setup_database.py

# Run development server
python run.py
```

`setup_database.py` uses the database in your `.env`. It is safe to run again: run it after every change to `lesson_data.py`. It updates lessons in place and merges duplicates, so saved results are kept. It replaces the older `mock*.py` scripts, whose lessons used keys that had not been taught yet.

Run the backend tests with `pip install -r requirements-dev.txt` and `pytest`. They need no AWS, Stripe or Supabase access.

The stories in `frontend/public/story-texts` are made by `frontend/scripts/build_stories.py` from Project Gutenberg's text files of books whose copyright has ended. `frontend/public/words.txt` comes from the SCOWL word lists; `words-fr.txt` comes from the npm package an-array-of-french-words. The two copyright files next to them have to stay.

The website's French is in `frontend/src/i18n/fr.json`, by its English text. `node scripts/check_french.mjs` in `frontend` lists texts that have no French yet.

On Supabase, `setup_database.py` also runs `supabase_rls.sql`, which stops the tables from being readable through Supabase's public API.

### Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Docker Setup
```bash
# Run both frontend and backend
docker-compose up

# Run only backend
docker-compose up backend

# Run only frontend
docker-compose up frontend
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature-amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.


