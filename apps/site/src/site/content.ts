// All website copy in one place (English). Placeholder until launch: links to the app stores,
// WhatsApp and email are filled in when they exist.

export type IconName =
  | 'bag'
  | 'tool'
  | 'pill'
  | 'box'
  | 'shield'
  | 'map'
  | 'chat'
  | 'mic'
  | 'cash'
  | 'clock'
  | 'star'
  | 'id'
  | 'phone'
  | 'heart'
  | 'bike'
  | 'sos'
  | 'route'
  | 'check';

export const CONTACT = {
  email: 'homecare.pk.app@gmail.com',
  whatsapp: '', // e.g. https://wa.me/92300xxxxxxx when the business number is ready
  cities: ['Islamabad', 'Rawalpindi'],
};

/** Where "Download the app" goes until the Play Store listing exists. */
export const DOWNLOAD_URL = '#download';

export const NAV = [
  { label: 'Errands', href: '/errands' },
  { label: 'Home services', href: '/home-services' },
  { label: 'Earn with us', href: '/earn' },
  { label: 'Safety', href: '/safety' },
  { label: 'About', href: '/about' },
  { label: 'Support', href: '/support' },
];

export const FOOTER = [
  {
    title: 'Services',
    links: [
      { label: 'Errands & groceries', href: '/errands' },
      { label: 'Home services', href: '/home-services' },
      { label: 'Voice assistant', href: '/#assistant' },
    ],
  },
  {
    title: 'Earn with us',
    links: [
      { label: 'Become a rider', href: '/earn' },
      { label: 'Become a home professional', href: '/earn#pros' },
      { label: 'Requirements', href: '/earn#requirements' },
    ],
  },
  {
    title: 'Safety',
    links: [
      { label: 'For customers', href: '/safety' },
      { label: 'For partners', href: '/safety#partners' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Support', href: '/support' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Delete account', href: '/delete-account' },
    ],
  },
];

export type Card = { icon: IconName; title: string; body: string; links?: { label: string; href: string }[] };

export const SERVICES: Card[] = [
  {
    icon: 'bag',
    title: 'Errands & groceries',
    body: 'Anything from any shop: sabzi, groceries, bakery, meat, food. A nearby rider buys it and brings it to your door.',
    links: [
      { label: 'For customers', href: '/errands' },
      { label: 'For riders', href: '/earn' },
    ],
  },
  {
    icon: 'pill',
    title: 'Pharmacy runs',
    body: 'Send a photo of the prescription or the list. Your rider picks it up from the pharmacy you choose.',
    links: [{ label: 'How it works', href: '/errands' }],
  },
  {
    icon: 'tool',
    title: 'Home repairs',
    body: 'Plumbing, electrical, AC and more. A verified professional comes now or at a time you pick, and agrees the price first.',
    links: [
      { label: 'For customers', href: '/home-services' },
      { label: 'For professionals', href: '/earn#pros' },
    ],
  },
  {
    icon: 'box',
    title: 'Pick & drop',
    body: 'Forgot the keys or need a parcel taken across town? A rider picks it up and drops it off.',
    links: [{ label: 'How it works', href: '/errands' }],
  },
];

export const HOW_IT_WORKS: Card[] = [
  { icon: 'chat', title: 'Tell us what you need', body: 'Type it, snap a photo of your list, record a voice note, or just say it to your assistant.' },
  { icon: 'map', title: 'Someone nearby accepts', body: 'We find the closest verified rider or professional. You see who is coming and follow them live on the map.' },
  { icon: 'cash', title: 'Pay when it is done', body: 'Clear price before anything starts. Pay in cash at your door, with the shop receipt for every item.' },
];

export const ASSISTANT = {
  title: 'Just say what you need',
  body: 'Name your own assistant and talk to it in Urdu, English or Roman Urdu. "Do kilo tamatar aur ek darjan anday" or "kal subah plumber chahiye". It prepares the order and you confirm with one tap.',
  points: ['Understands Urdu, English and Roman Urdu', 'Answers out loud', 'Nothing is ordered until you confirm'],
};

export const SAFETY_HOME: Card[] = [
  { icon: 'id', title: 'Every partner verified', body: 'National ID, a live selfie and documents checked by our team before anyone can work.' },
  { icon: 'map', title: 'Live tracking & trip sharing', body: 'Follow your rider on the map and share the trip with family in one tap.' },
  { icon: 'sos', title: 'SOS in the app', body: 'Reach emergency services or our team instantly during any order.' },
];

export const CUSTOMER_BENEFITS: Record<'errands' | 'home', Card[]> = {
  errands: [
    { icon: 'bag', title: 'Any shop, any item', body: 'Your favourite kiryana, the pharmacy around the corner or a bakery across town.' },
    { icon: 'check', title: 'Ask before replacing', body: 'Item not available? Your rider asks you first with a photo and price, you decide.' },
    { icon: 'cash', title: 'Cash on delivery', body: 'Pay the shop bill plus a clear delivery fee. The receipt photo is in the app.' },
    { icon: 'clock', title: 'Fast and nearby', body: 'We look for riders near you first, so most errands arrive within the hour.' },
  ],
  home: [
    { icon: 'id', title: 'Verified professionals', body: 'Checked ID, selfie and ratings from real customers in your city.' },
    { icon: 'cash', title: 'Price before work', body: 'The professional sends the price in the app. Approve it, or pay only the visit.' },
    { icon: 'clock', title: 'Now or later', body: 'Get someone right away or book a time slot that suits you.' },
    { icon: 'heart', title: 'Free revisit', body: 'Same problem came back within days? Book a free revisit from the app.' },
  ],
};

export const STEPS: Record<'errands' | 'home', Card[]> = {
  errands: [
    { icon: 'chat', title: 'Write, snap or say your list', body: 'Choose a shop or let the rider pick the nearest one.' },
    { icon: 'bike', title: 'A rider nearby accepts', body: 'See their name, photo, vehicle and rating, and watch them on the map.' },
    { icon: 'cash', title: 'Delivered to your door', body: 'Check your items and pay the bill plus delivery fee in cash.' },
  ],
  home: [
    { icon: 'tool', title: 'Describe the problem', body: 'Add a photo or voice note and choose now or a time slot.' },
    { icon: 'id', title: 'A verified pro comes', body: 'Follow them live, then approve the price before any work starts.' },
    { icon: 'star', title: 'Pay and rate', body: 'Pay in cash when the job is done and rate your professional.' },
  ],
};

export type Faq = { q: string; a: string };

export const FAQ: Record<'errands' | 'home' | 'earn' | 'app', Faq[]> = {
  errands: [
    { q: 'How much is delivery?', a: 'The delivery fee depends on the distance from the shop to your door and is shown before you order. You pay it in cash with the shop bill.' },
    { q: 'What if an item is not available?', a: 'Your rider asks you in the app, with a photo and price of an alternative. You approve or skip it.' },
    { q: 'Can I order for someone else?', a: 'Yes. Save their address with their name and number and the rider will contact them at the door.' },
  ],
  home: [
    { q: 'How do I know the price?', a: 'There is a fixed visit fee. After checking the problem, the professional sends the price for labour and parts. Nothing starts until you approve.' },
    { q: 'What if I decline the price?', a: 'You only pay the visit fee. No pressure, no arguments at the door.' },
    { q: 'Which services are available?', a: 'Plumbing, electrical work, AC service and repair, and mechanics, with more coming soon.' },
  ],
  earn: [
    { q: 'What are the requirements?', a: 'You must be 18 or older with a valid CNIC. Riders on a motorbike, car or rickshaw also need a driving licence and vehicle registration. Home professionals choose their trades.' },
    { q: 'Do I need a separate app?', a: 'No. Use the same HomeCare app: open the menu and tap Rider mode to apply and go online.' },
    { q: 'How long does approval take?', a: 'Our team usually reviews applications within one working day.' },
    { q: 'How do I get paid?', a: 'Customers pay in cash at the door. Your earnings are shown in the app for every job.' },
  ],
  app: [
    { q: 'Where is HomeCare available?', a: 'Across Islamabad and Rawalpindi.' },
    { q: 'How do I sign in?', a: 'With your phone number, Google or email. Every account confirms a phone number with a code.' },
    { q: 'How do I delete my account?', a: 'In the app go to Settings and Delete account, or follow the steps on our Delete account page.' },
  ],
};

export const EARN_BENEFITS: Card[] = [
  { icon: 'clock', title: 'Your hours', body: 'Go online when it suits you and offline whenever you like. No shifts, no penalties.' },
  { icon: 'route', title: 'Jobs near you', body: 'Orders are offered to the nearest partner first, so less time on the road and more jobs in a day.' },
  { icon: 'cash', title: 'Clear earnings', body: 'See the fee before you accept. Customers pay in cash at the door.' },
  { icon: 'shield', title: 'Safety and support', body: 'In-app SOS, chat and a team that has your back on every job.' },
];

export const REQUIREMENTS = {
  everyone: ['18 years or older', 'Valid CNIC (front and back photos)', 'A clear selfie for verification', 'An Android phone with internet'],
  riders: ['Driving licence for your vehicle', 'Vehicle registration (book or smart card)', 'Photo of the vehicle with its number plate'],
};

export const JOIN_STEPS: Card[] = [
  { icon: 'phone', title: 'Get the app', body: 'Sign in with your phone number.' },
  { icon: 'bike', title: 'Open Rider mode', body: 'Menu → Rider mode, then choose rider or home professional.' },
  { icon: 'id', title: 'Upload documents', body: 'CNIC, selfie and, for riders, licence and vehicle papers.' },
  { icon: 'check', title: 'Get approved and earn', body: 'Once approved, go online and start taking jobs.' },
];

export const SAFETY_CUSTOMERS: Card[] = [
  { icon: 'id', title: 'Verified partners', body: 'Every rider and professional is checked with their national ID and a live selfie.' },
  { icon: 'map', title: 'Live tracking', body: 'See exactly where your rider or professional is, all the way to your door.' },
  { icon: 'heart', title: 'Share your trip', body: 'Send a live tracking link to family with one tap.' },
  { icon: 'sos', title: 'SOS button', body: 'Call emergency services or alert our team during any active order.' },
  { icon: 'chat', title: 'Chat in the app', body: 'Talk to your rider without sharing personal numbers in public.' },
  { icon: 'star', title: 'Ratings that count', body: 'Low-rated partners are reviewed by our team.' },
];

export const SAFETY_PARTNERS: Card[] = [
  { icon: 'sos', title: 'Emergency help', body: 'The same SOS button is available to every partner on every job.' },
  { icon: 'chat', title: 'Report a problem', body: 'Flag an issue with a customer or an order straight from the app.' },
  { icon: 'shield', title: 'Fair reviews', body: 'Disputes are looked at by a person, not an algorithm.' },
];

export const VALUES: Card[] = [
  { icon: 'shield', title: 'Trust first', body: 'Verified people, clear prices and real receipts. Always.' },
  { icon: 'heart', title: 'Built for Pakistani homes', body: 'Urdu and English, cash payments and everyday phones.' },
  { icon: 'cash', title: 'Fair for everyone', body: 'Customers pay a fair price; riders and professionals earn a fair living.' },
];

/** The people behind HomeCare (About page). Add the LinkedIn link and second partner when ready. */
export type Person = { name: string; role: string; photo?: string; linkedin?: string };

export const TEAM: Person[] = [
  { name: 'Muhammad Awais', role: 'Co-founder', photo: '/team/muhammad-awais.jpg', linkedin: '' },
  { name: 'Co-founder', role: 'Details coming soon' },
];
