# HomeCare — app design brief (for Google Stitch)

Paste the **Brief** once, then ask for **one screen at a time** using the screen prompts below. Attach your
reference screenshots (and the logo) with each request.

---

## Brief

**App name:** HomeCare

**What it is:** A mobile app for Islamabad and Rawalpindi, Pakistan, that brings everyday help to your door.
One app, two services:

- **Sauda Run:** a nearby rider buys anything from any shop (vegetables, groceries, medicine, bakery, food)
  and delivers it. Paid in cash on delivery.
- **Ustaad:** a verified plumber, electrician, AC technician or mechanic comes to your home, now or at a
  booked time, and sends a price for approval before starting work.

The same app has a **partner mode** for riders and ustaads (switched from the profile/menu, like inDrive's
driver mode). Every partner is verified with their national ID (CNIC) and a selfie. Customers can also tap
a mic and talk to the app's voice assistant (they name it, e.g. "Jack") in Urdu or English.

**Who it's for:** Busy families, working professionals, elderly parents and students in Pakistani cities who
want things done at home quickly and safely, by someone they can trust. Also riders and skilled workers who
earn through it. Many users are not very tech-savvy and may use low-cost Android phones.

**How it should feel:** trustworthy, helpful, local, quick, warm, safe. Simple and friendly, like a reliable
neighbour, not a bank. Inspired by the clean, bold, map-first style of inDrive and Yango, but with its own
identity.

**Design principles:**
- Map-first home screen with a rounded bottom sheet that slides up (sheet slides down when the map is tapped).
- Big touch targets (at least 48 dp), large readable text, high contrast.
- Few words, clear icons next to every label; one main action per screen.
- Every important step shows a status (e.g. "Finding a rider", "On the way") and the person's name and photo
  with a "CNIC verified" badge.
- Money is always clear: delivery fee / visit fee shown before ordering; cash on delivery.
- Safety visible but calm: SOS button and "Share trip with family" on active orders.
- Works in English and Urdu (right-to-left layout and Urdu Nastaliq text where Urdu is used).

**Visual style:**
- Brand colours: deep trustworthy blue (primary) and fresh green (accent), white backgrounds, soft light-grey
  surfaces. Service accents: **amber** for Sauda Run, **blue** for Ustaad. Red only for SOS / errors.
- Rounded corners (12–16 dp), soft shadows on cards and the bottom sheet, flat icons (rounded, filled style).
- Typography: a clean rounded sans-serif (Plus Jakarta Sans / Nunito / Poppins style); Noto Nastaliq Urdu for
  Urdu text.
- Use the attached HomeCare logo in the header, splash and sign-in screens.
- Light mode first (dark mode later).

**Avoid:** clutter, tiny text, long paragraphs, stock photos of people, medical/elderly-care imagery, copying
inDrive/Careem/Bykea/Foodpanda/Uber layouts or colours exactly.

**Reference images:** I've attached screens I like. Take the [layout / colours / cards / spacing — say what
you like about each] from them, but create an original design.

**Deliver:** high-fidelity mobile screens (Android, ~360×800), consistent across all screens, with the same
colours, fonts, buttons and cards. Show 2–3 variations of the first screen so we can choose a direction,
then keep that style for the rest.

---

## Screen prompts (one per request)

1. **Home (customer):** full-screen map with the user's location pin; top-left greeting chip with avatar;
   bottom sheet with the delivery address chip, a big "Ask Jack" voice button (mic), a search bar ("What do you
   need?"), two large service cards — Sauda Run (amber) and Ustaad (blue) — and smaller tiles for Pharmacy and
   Pick & drop. Bottom tab bar: Home, Orders, Account.
2. **Voice assistant:** chat-style screen with the assistant's name at the top, a large round mic button at the
   bottom ("Tap to talk" / "Listening…" with a timer), the user's spoken words as a bubble, the assistant's
   reply, and a confirmation card showing the order (items, shop, address, fee note) with "Place order" and
   "Change something".
3. **New Sauda Run order:** category chips (Sabzi, Grocery, Meat, Bakery, Pharmacy, Food, Pick & drop), a list
   field, "Record your list" voice note button, add up to 4 photos, preferred shop, delivery address card, fee
   card ("Delivery fee from Rs 150, cash on delivery"), big "Place order" button.
4. **Order tracking:** status card with steps (Finding a rider → Going to shop → At the shop → On the way →
   Delivered), small map with the rider moving, rider card (photo, name, "CNIC verified", Call and Chat
   buttons), a "question from your rider" card ("Olpers not available — get Nestle instead? Yes / No"),
   payment breakdown (items + delivery fee = total), SOS and "Share trip with family".
5. **Ustaad booking:** trade chips with icons (Plumber, Electrician, AC technician, Mechanic), problem
   description, photos, "Come now (+25%)" vs "Pick a time" cards with day and time chips, favourite ustaad
   option, address, visit fee card, "Book ustaad" button.
6. **Ustaad price approval:** booking status, ustaad card, a highlighted price card (labour + parts = total,
   "visit fee included") with "Approve & start work" and "Decline (visit fee only)".
7. **Orders list:** active and past orders and bookings as cards with an icon, title, code, date, status badge
   and amount.
8. **Partner home (partner mode):** large Online/Offline switch card, earnings today, an incoming job offer card
   with a 30-second countdown bar (service, distance, fee, items or problem) with "Accept" and "Skip", and a map
   of the area.
9. **Partner active job:** step-by-step big buttons ("I'm at the shop" → bill amount + bill photo → "On my way" →
   "Delivered & cash collected"), customer name with Call/Chat, navigation button.
10. **Sign in:** welcome screen with logo and the two services, phone number entry with +92 prefix, 6-digit code
    screen, short profile setup (name, language English/Urdu).
11. **Account:** profile card, saved addresses, "Prefer a woman rider or ustaad" switch, assistant name,
    language switch (English / اردو), "Switch to partner mode", help, Terms, Privacy, sign out, delete account.
