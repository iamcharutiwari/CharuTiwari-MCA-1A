# Express App

A multi-page Express.js application using EJS as the template engine.

## Features

- **6 routes** (5 GET + 1 POST) across 5 pages
- EJS templating with shared header/footer partials
- Contact form with POST handling and success feedback
- Services page with dynamic data
- Gallery page with external images
- Responsive CSS styling

## Pages

| Route            | Method | Description            |
|------------------|--------|------------------------|
| `/`              | GET    | Home page              |
| `/about`         | GET    | About page             |
| `/contact`       | GET    | Contact form           |
| `/contact`       | POST   | Handle form submission |
| `/services`      | GET    | Services listing       |
| `/gallery`       | GET    | Image gallery          |

## How to Run

```bash
npm install
node app.js
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.
