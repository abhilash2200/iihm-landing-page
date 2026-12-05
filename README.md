# Indian Institute of Hotel Management (Indian IHM) - Landing Page

A high-proficiency, responsive landing page for the **Indian Institute of Hotel Management (Indian IHM)** in Salt Lake City, Kolkata.

## Features

- **Programmes & Courses (Interactive 3-Way Tabs)**:
  - **Bachelor Programmes**:
    - Bachelor in Hotel Management
    - Bachelor in Hospitality Management
    - Bachelor in Culinary Management
  - **Masters / MBA Programmes**:
    - Masters / MBA in Hotel Management
    - Masters / MBA in Hospitality Management
    - Masters in Culinary Management
  - **Diploma Programmes (Professional Fast-Track)**:
    - Diploma in Hotel Management (12 / 18 Months)
    - Diploma in Hospitality Management (12 / 18 Months)
    - Diploma in Culinary Management (12 / 18 Months)
- **High-Contrast Hero Section with Ambient Video & Glassmorphism Form**:
  - Official Indian IHM campus video background.
  - Interactive admission counseling form with real-time feedback.
  - Dedicated video lightbox modal with sound & playback controls.
- **Why Choose Us**: Institutional pillars covering practical grooming, global placements, and celebrity masterclasses.
- **ADVANTAGE@Indianihm**: 12-point institutional excellence grid directly from `indianihm.com`.
- **Campus & Training Labs**: Highlights Food Production & Bakery Labs, 5-Star Mock Suites, and Smart Lecture Halls.
- **Industry Speak**: Featuring testimonials from Chef Ranveer Brar, Padma Shri Chef Sanjeev Kapoor, and Chef Balpreet Singh Chadha.
- **Video Testimonials**: High-definition video showcase featuring authentic student and alumni placement stories (USA international placement, 5-star hotel executive placements, and career milestones), complete with native HTML5 controls, high-res poster frames, and a dual-player lightbox theater modal (MP4 + YouTube).
- **Our Alumni**: Authentic graduate placement records across Italy (P&O Cruises), UK, Goa (Club Mahindra), and New Delhi.
- **Smooth Interaction & Animation**:
  - Deferred Lenis smooth scroll via dynamic ES module import.
  - Preloaded hero preview image with deferred ambient video crossfade.
  - Parallax hero background.
  - Direct admission portal modal with course pre-selection.
  - Responsive mobile overlay navigation.

## Tech Stack

- **HTML5 / CSS3 (`assets/css/style.css`) / JavaScript (`assets/js/main.js`, `defer`)**
- **Lenis Smooth Scroll** (`lenis`)
- **Google Fonts**: Plus Jakarta Sans & Outfit (preloaded with `display=swap`)
- **No external build step or framework required** — runs directly in any modern browser.

## Getting Started

Simply open `index.html` in your web browser, or serve it via any static web server:

```bash
# Using Python
python -m http.server 3000

# Using Node.js npx
npx serve .
```

Visit `http://localhost:3000` to view v1 (`index.html`), or `http://localhost:3000/index-v2.html` for v2.

## v2 Build (Tailwind CSS v4 CLI + esbuild)

`index-v2.html` loads its compiled Tailwind CSS v4 stylesheet (`assets/css/v2.css`) and bundled deferred script (`assets/js/v2.js`) built from `src/v2/`:

```bash
npm install
npm run build:v2
```

For live watching during development:

```bash
npm run watch:v2:css
npm run watch:v2:js
```
