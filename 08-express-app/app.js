const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// ── Middleware ────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Routes ───────────────────────────────────────────────

// GET / – Home page
app.get('/', (req, res) => {
    res.render('index', { title: 'Home' });
});

// GET /about – About page
app.get('/about', (req, res) => {
    res.render('about', { title: 'About Us' });
});

// GET /contact – Contact form
app.get('/contact', (req, res) => {
    res.render('contact', { title: 'Contact Us', success: false });
});

// POST /contact – Handle form submission
app.post('/contact', (req, res) => {
    const { name, email, message } = req.body;
    console.log('📩 Contact form submission:', { name, email, message });
    res.render('contact', { title: 'Contact Us', success: true });
});

// GET /services – Services page
app.get('/services', (req, res) => {
    const services = [
        { icon: '💻', name: 'Web Development', desc: 'Modern, responsive websites built with the latest technologies.' },
        { icon: '📱', name: 'Mobile Apps', desc: 'Native and cross-platform mobile applications.' },
        { icon: '☁️', name: 'Cloud Solutions', desc: 'Scalable cloud infrastructure and deployment pipelines.' },
        { icon: '🎨', name: 'UI/UX Design', desc: 'User-centred design that delights and converts.' },
        { icon: '🔒', name: 'Cybersecurity', desc: 'Protect your assets with industry-leading security practices.' },
        { icon: '📊', name: 'Data Analytics', desc: 'Turn raw data into actionable business insights.' }
    ];
    res.render('services', { title: 'Services', services });
});

// GET /gallery – Gallery page
app.get('/gallery', (req, res) => {
    const images = [
        { src: 'https://picsum.photos/seed/a1/400/300', caption: 'Mountain Sunrise' },
        { src: 'https://picsum.photos/seed/a2/400/300', caption: 'City Skyline' },
        { src: 'https://picsum.photos/seed/a3/400/300', caption: 'Forest Trail' },
        { src: 'https://picsum.photos/seed/a4/400/300', caption: 'Ocean Waves' },
        { src: 'https://picsum.photos/seed/a5/400/300', caption: 'Desert Dunes' },
        { src: 'https://picsum.photos/seed/a6/400/300', caption: 'Northern Lights' }
    ];
    res.render('gallery', { title: 'Gallery', images });
});

// ── Start ────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
