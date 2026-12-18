# Deliciously Interactive

React website for an online learning platform, built with Vite and React Router.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open the address shown in the terminal (usually http://localhost:5173).

To make the files for your web host, run `npm run build` and upload the `dist` folder to the root of your domain.

## Pages

| Address | Page |
| --- | --- |
| `#/about` | About (opens first) |
| `#/home` | Home |
| `#/courses` | Courses |
| `#/contact` | Contact |
| `#/dashboard` | Student dashboard |
| `#/admin` | Admin dashboard |

## Where things are

```
public/img/        pictures
src/App.jsx        list of pages and addresses
src/context/       shared state: courses, enrollments, dialogs, messages
src/data/          course list and sample dashboard data
src/components/    header, footer, cards, dialogs, icons
src/pages/         one file per page; student/ and admin/ for dashboards
src/styles/        CSS, with responsive.css loaded last
```

## Common changes

- **Courses:** edit `src/data/courses.js`
- **Dashboard numbers and names:** edit `src/data/dashboard.js`
- **Social links:** edit `src/components/SocialLinks.jsx`
- **Pictures:** replace a file in `public/img` and keep the same name

## Not connected yet

This is the front end only. Data resets on reload. These need a backend:

- **Sign-in:** `LoginModal` in `src/components/modals.jsx`. The dashboards are open to anyone until you add this.
- **Contact form:** `onSubmit` in `src/pages/Contact.jsx`
- **Video upload:** `UploadVideoModal` in `src/components/modals.jsx`
- **Saving courses, students and progress:** the functions in `src/context/AppContext.jsx`
