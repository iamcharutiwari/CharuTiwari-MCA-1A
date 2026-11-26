# 🎭 LaughLab – Premium Random Joke Generator Website

**LaughLab** is a modern, SaaS-grade interactive joke generator web application built with HTML5, CSS3, and Vanilla JavaScript. It leverages [JokeAPI v2](https://v2.jokeapi.dev/) for real-time humor feeds across multiple categories with full offline and error-resilience fallbacks.

---

## 🌟 Key Features

1. **Live JokeAPI v2 Integration**: Generates fresh jokes via asynchronous fetch requests.
2. **Category Filters**:
   - `Any`
   - `Programming`
   - `Miscellaneous`
   - `Pun`
   - `Spooky`
   - `Christmas`
   - `Dark`
3. **Single & Two-Part Support**:
   - Single jokes render instantly with custom quotation markers.
   - Two-part jokes feature an interactive **"Click to reveal punchline"** teaser button for comedic timing.
4. **Favorites System**:
   - Save favorite jokes with an animated heart toggle.
   - Stored in browser `LocalStorage` with persistent counts across sessions.
   - Delete individual favorites or clear the entire vault with one click.
5. **Joke History**:
   - Tracks the most recent jokes generated during the session.
   - Quick one-click copy button for each archived joke.
6. **Joke of the Day (JOTD)**:
   - A daily curated joke tailored based on the current calendar day.
7. **Surprise Me**:
   - Wild mode that randomly selects a category and fetches an unexpected joke.
8. **Keyboard Shortcut**:
   - Press <kbd>Space</kbd> anywhere on the page to instantly roll another joke.
9. **Copy & Share**:
   - One-click clipboard copy.
   - Native Web Share API integration on supported mobile & desktop devices with automatic fallback to clipboard.
10. **Dark / Light Theme Toggle**:
    - Default theme is dark navy with purple/violet glowing gradients.
    - Full light mode support saved in `LocalStorage`.
11. **Toast Notifications & Loading Skeleton**:
    - Smooth slide-in micro-notifications for user feedback (copied, favorited, switched theme).
    - Shimmering skeleton loader during network calls.

---

## 📁 Project Folder Structure

```
06-random-jokes/
│
├── index.html          # Semantic HTML5 layout and sections
├── README.md           # Documentation and run instructions
│
├── css/
│   └── style.css       # Glassmorphism, animations, color palettes & responsive rules
│
└── js/
    └── script.js       # Modular Vanilla JS: API fetch, LocalStorage, event handling
```

---

## 🚀 How to Run Locally

### Option 1: Direct File Opening
Double-click `index.html` or open it directly in any modern browser:
```bash
start index.html
```

### Option 2: Local HTTP Server (Recommended)
You can serve the directory using Python, Node, or VS Code Live Server:

**Using Python 3:**
```bash
python -m http.server 8080
```
Then navigate to: `http://localhost:8080/06-random-jokes/`

**Using Node `npx serve`:**
```bash
npx serve .
```

---

## 🛠️ Technology Stack
- **HTML5**: Semantic tags, accessible ARIA roles, scalable structure.
- **CSS3**: CSS Grid, Flexbox, Custom CSS Properties (Variables), Glassmorphism backdrop-filters, custom keyframe animations.
- **Vanilla JavaScript**: ES6+ modules, Fetch API, Async/Await, Web Share API, Clipboard API, Web Storage API.
- **JokeAPI v2**: Safe-filtered endpoints (`blacklistFlags=nsfw,religious,political,racist,sexist,explicit`).
