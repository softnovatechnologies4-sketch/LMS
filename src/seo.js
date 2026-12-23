// What search engines and AI answer engines read about the site: one place for the
// business facts (the "entity"), each public page's title and description, and the FAQ.
// Plain data, so scripts/seo-build.mjs can use it at build time too.
// Change the facts here and every page, the schema, sitemap and llms.txt follow.

export const business = {
  name: 'Everything Practically',
  alternateName: 'Practically Everything',
  description:
    'Everything Practically is a Sri Lankan online learning platform with beginner-friendly, step-by-step video courses in Fiverr freelancing and trading.',
  email: 'everythingpractically2024@gmail.com',
  phones: ['+94721752918', '+94781169557'],
  city: 'Colombo',
  country: 'LK',
  countryName: 'Sri Lanka',
  logo: '/img/logo.webp',
  image: '/img/photo-students.webp',
  languages: ['si', 'en'],
  topics: ['Fiverr freelancing', 'Online freelancing', 'Trading', 'Technical analysis', 'Risk management', 'Digital skills'],
  sameAs: [
    'https://www.youtube.com/@Practicallyeverything2024',
    'https://www.instagram.com/everything_practically',
    'https://www.tiktok.com/@practicallyeveryt',
  ],
};

// The public pages, in sitemap order. text: what a crawler that does not run JavaScript sees
// (and the first thing a visitor sees while the page loads). Keep it true to the page.
export const pages = [
  {
    path: '/about',
    file: 'about.html',
    title: 'About Everything Practically | Online Courses in Sri Lanka',
    description:
      'Everything Practically is a Sri Lankan online learning platform with beginner-friendly video courses in Fiverr freelancing and trading. Learn step by step, anytime.',
    heading: 'Learn practical skills. Build your future.',
    text: [
      'Everything Practically is an online learning platform designed to make digital skills and financial education accessible to everyone.',
      'We provide beginner-friendly video courses in Fiverr freelancing and trading, helping learners develop practical knowledge step by step.',
      'Our mission: to provide affordable, practical, and beginner-friendly online education that helps everyone develop valuable digital skills and financial knowledge.',
      'ප්‍රායෝගික කුසලතා ඉගෙන ගන්න. Fiverr ෆ්‍රීලාන්සිං සහ ට්‍රේඩිං පිළිබඳ ආරම්භකයින්ට ගැළපෙන වීඩියෝ පාඨමාලා.',
    ],
    priority: '1.0',
  },
  {
    path: '/home',
    file: 'home.html',
    title: 'Learn Fiverr Freelancing & Trading Online | Everything Practically',
    description:
      'Start Fiverr freelancing and trading from zero with easy video lessons. Build gigs, find clients, read charts and manage risk. Earn a certificate when you finish.',
    heading: 'Learn. Earn. Grow.',
    text: [
      'Start your journey into the world of Freelancing and Trading. Learn from complete beginner level through easy-to-follow video lessons and practical guidance.',
      'Fiverr freelancing: create your account, build attractive gigs, find clients, deliver quality work, and grow your online freelancing career.',
      'Trading: understand market fundamentals, chart analysis, technical indicators, risk management, and trading strategies through step-by-step video lessons.',
      'Complete your course and receive a course completion certificate.',
    ],
    priority: '0.9',
  },
  {
    path: '/courses',
    file: 'courses.html',
    title: 'Online Courses: Fiverr Freelancing & Trading | Everything Practically',
    description:
      'Browse beginner-friendly online video courses in Fiverr freelancing and trading. Pick a category, create a free account and track your progress.',
    heading: 'Find your next course',
    text: [
      'Pick a category to see its courses, or search by topic.',
      'Categories: Fiverr freelancing and Trading.',
      'Create a free account and every course you open is saved to your dashboard.',
    ],
    priority: '0.9',
  },
  {
    path: '/contact',
    file: 'contact.html',
    title: 'Contact Everything Practically | Colombo, Sri Lanka',
    description:
      'Questions about our Fiverr and trading courses? Call 072 175 2918 or 078 116 9557, email us or chat on WhatsApp. Based in Colombo, Sri Lanka.',
    heading: "Let's talk",
    text: [
      'Questions, ideas or feedback? We would love to hear from you.',
      'Email: everythingpractically2024@gmail.com. Phone: 072 175 2918 / 078 116 9557. Colombo, Sri Lanka.',
    ],
    priority: '0.7',
    faq: true,
  },
  {
    path: '/register',
    file: 'register.html',
    title: 'Create Your Free Student Account | Everything Practically',
    description:
      'Create your free Everything Practically student account to enrol in Fiverr freelancing and trading courses and track your progress.',
    heading: 'Start learning today',
    text: ['Create your student account to enrol in courses and track your progress.'],
    priority: '0.6',
  },
];

// Shown in the FAQ dialog (Contact page) and given to search engines as FAQPage schema,
// so both always say the same thing.
export const faqs = [
  ['How do I find a course?', 'Open Courses, then search by keyword or pick a category.'],
  ['Where can I see my progress?', 'Your student dashboard shows overall progress and how far you are in each course.'],
  ['Can I learn on my phone?', 'Yes. Every page adapts to phones, tablets and computers.'],
  ['How do I get help?', 'Use the form on the Contact page or email everythingpractically2024@gmail.com.'],
];

// The part of the site that should never be in search results.
export const privatePaths = ['/dashboard', '/admin', '/api/'];

export const pageFor = (pathname) => pages.find((p) => p.path === pathname.replace(/\/+$/, ''));

// The site's structured data (JSON-LD) for one page: who the business is, the website,
// the page itself with its breadcrumb, and the FAQ where it is shown.
export function schemaFor(page, site) {
  const org = `${site}/#organization`;
  const graph = [
    {
      '@type': ['EducationalOrganization', 'LocalBusiness'],
      '@id': org,
      name: business.name,
      alternateName: business.alternateName,
      description: business.description,
      url: `${site}/`,
      logo: { '@type': 'ImageObject', url: site + business.logo },
      image: site + business.image,
      email: business.email,
      telephone: business.phones[0],
      address: { '@type': 'PostalAddress', addressLocality: business.city, addressCountry: business.country },
      areaServed: { '@type': 'Country', name: business.countryName },
      knowsLanguage: business.languages,
      knowsAbout: business.topics,
      sameAs: business.sameAs,
      contactPoint: business.phones.map((telephone) => ({
        '@type': 'ContactPoint',
        telephone,
        email: business.email,
        contactType: 'customer support',
        areaServed: business.country,
        availableLanguage: ['Sinhala', 'English'],
      })),
    },
    {
      '@type': 'WebSite',
      '@id': `${site}/#website`,
      url: `${site}/`,
      name: business.name,
      publisher: { '@id': org },
      inLanguage: ['en', 'si'],
    },
  ];
  if (page) {
    graph.push({
      '@type': page.faq ? ['WebPage', 'FAQPage'] : 'WebPage',
      '@id': `${site}${page.path}#webpage`,
      url: site + page.path,
      name: page.title,
      description: page.description,
      isPartOf: { '@id': `${site}/#website` },
      about: { '@id': org },
      inLanguage: 'en',
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: business.name, item: `${site}/` },
          { '@type': 'ListItem', position: 2, name: page.heading, item: site + page.path },
        ],
      },
      ...(page.faq && {
        mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      }),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
