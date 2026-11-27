import { useEffect } from 'react';

import {
  ASSISTANT,
  CONTACT,
  CUSTOMER_BENEFITS,
  EARN_BENEFITS,
  FAQ,
  HOW_IT_WORKS,
  JOIN_STEPS,
  REQUIREMENTS,
  SAFETY_CUSTOMERS,
  SAFETY_HOME,
  SAFETY_PARTNERS,
  SERVICES,
  STEPS,
  TEAM,
  VALUES,
} from './content';
import { Cards, Checklist, DownloadBand, DownloadButton, FaqList, Hero, Icon, PhoneMock, Section, Steps, Team } from './ui';

function useTitle(title: string) {
  useEffect(() => {
    document.title = title === 'HomeCare' ? 'HomeCare — Everything you need, at your doorstep' : `${title} — HomeCare`;
  }, [title]);
}

export function HomePage() {
  useTitle('HomeCare');
  return (
    <>
      <Hero
        highlight="Everything you need,"
        rest="at your doorstep"
        sub="Errands from any shop and verified home repairs in Islamabad and Rawalpindi. One app, fair prices, pay in cash."
        aside={<PhoneMock />}
      />

      <Section eyebrow="HomeCare app" title="One app, many services">
        <Cards items={SERVICES} columns={4} />
      </Section>

      <Section tone="soft" eyebrow="Simple" title="How it works">
        <Cards items={HOW_IT_WORKS} />
      </Section>

      <section id="assistant" className="section">
        <div className="wrap split">
          <div>
            <p className="eyebrow">Voice assistant</p>
            <h2>{ASSISTANT.title}</h2>
            <p className="section-intro">{ASSISTANT.body}</p>
            <ul className="checklist">
              {ASSISTANT.points.map((p) => (
                <li key={p}>
                  <Icon name="check" size={20} />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="assistant-card" aria-hidden="true">
            <div className="bubble bubble-me">Do kilo tamatar aur ek darjan anday, Ali Kiryana se</div>
            <div className="bubble bubble-ai">Got it! 2 kg tomatoes and a dozen eggs from Ali Kiryana to your home. Shall I place the order?</div>
            <span className="mic">
              <Icon name="mic" size={28} />
            </span>
          </div>
        </div>
      </section>

      <Section tone="soft" eyebrow="Safety" title="Your safety is our priority" intro="Every person who works through HomeCare is verified, and help is one tap away on every order.">
        <Cards items={SAFETY_HOME} />
        <p className="more">
          <a href="/safety">Learn more about safety →</a>
        </p>
      </Section>

      <section className="section">
        <div className="wrap split">
          <PhoneMock mode="rider" />
          <div>
            <p className="eyebrow">Earn with HomeCare</p>
            <h2>Ride or fix, on your terms</h2>
            <p className="section-intro">
              Deliver errands on your bike or take home repair jobs in your trade. Go online when it suits you and get orders near you.
            </p>
            <a className="btn btn-primary" href="/earn">
              Become a partner
            </a>
          </div>
        </div>
      </section>

      <Section tone="soft" eyebrow="Where we are" title="Available across the twin cities">
        <div className="cities">
          {CONTACT.cities.map((c) => (
            <span key={c} className="city">
              <Icon name="map" size={20} /> {c}
            </span>
          ))}
          <span className="city city-soon">More cities soon</span>
        </div>
      </Section>

      <DownloadBand />
    </>
  );
}

function ServicePage({ kind }: { kind: 'errands' | 'home' }) {
  const errands = kind === 'errands';
  useTitle(errands ? 'Errands & groceries' : 'Home services');
  return (
    <>
      <Hero
        highlight={errands ? 'Anything from any shop,' : 'Trusted help at home,'}
        rest={errands ? 'delivered to your door' : 'with the price agreed first'}
        sub={
          errands
            ? 'Groceries, sabzi, medicine, bakery or a parcel across town. A nearby rider buys it and brings it to you. Pay in cash on delivery.'
            : 'Plumbers, electricians, AC technicians and mechanics, all verified. Book now or for later and approve the price before work starts.'
        }
        aside={<PhoneMock />}
      />
      <Section eyebrow="How it works" title="Three simple steps">
        <Steps items={STEPS[kind]} />
      </Section>
      <Section tone="soft" eyebrow="Why HomeCare" title={errands ? 'Errands without the hassle' : 'Repairs without the worry'}>
        <Cards items={CUSTOMER_BENEFITS[kind]} columns={4} />
      </Section>
      <Section eyebrow="FAQ" title="Frequently asked questions">
        <FaqList items={FAQ[kind]} />
      </Section>
      <DownloadBand />
    </>
  );
}

export const ErrandsPage = () => <ServicePage kind="errands" />;
export const HomeServicesPage = () => <ServicePage kind="home" />;

export function EarnPage() {
  useTitle('Earn with us');
  return (
    <>
      <Hero
        highlight="Earn with HomeCare"
        rest="on your terms"
        sub="Deliver errands as a rider or take jobs as a home professional. Choose your hours, get jobs near you and get paid for every one."
        aside={<PhoneMock mode="rider" />}
      />
      <Section eyebrow="Benefits" title="Why partners choose us">
        <Cards items={EARN_BENEFITS} columns={4} />
      </Section>
      <Section id="requirements" tone="soft" eyebrow="Requirements" title="What you need">
        <div className="split split-top">
          <div>
            <h3>Everyone</h3>
            <Checklist items={REQUIREMENTS.everyone} />
          </div>
          <div>
            <h3>Riders with a motorbike, car or rickshaw</h3>
            <Checklist items={REQUIREMENTS.riders} />
          </div>
        </div>
      </Section>
      <Section id="pros" eyebrow="Join in minutes" title="How to become a partner" intro="Riders and home professionals use the same HomeCare app as customers.">
        <Steps items={JOIN_STEPS} />
        <div className="hero-cta">
          <DownloadButton />
        </div>
      </Section>
      <Section tone="soft" eyebrow="FAQ" title="Frequently asked questions">
        <FaqList items={FAQ.earn} />
      </Section>
      <DownloadBand title="Start earning with HomeCare" body="Download the app, open Rider mode and apply in a few minutes." />
    </>
  );
}

export function SafetyPage() {
  useTitle('Safety');
  return (
    <>
      <Hero
        highlight="Safety"
        rest="is never optional"
        sub="From verified partners to live tracking and an SOS button, every order is built around keeping you and your family safe."
        aside={
          <div className="shield-art" aria-hidden="true">
            <Icon name="shield" size={160} />
          </div>
        }
      />
      <Section eyebrow="For customers" title="Peace of mind on every order">
        <Cards items={SAFETY_CUSTOMERS} />
      </Section>
      <Section id="partners" tone="soft" eyebrow="For partners" title="We have your back too">
        <Cards items={SAFETY_PARTNERS} />
      </Section>
      <Section eyebrow="In an emergency" title="Help is one tap away" intro="Tap SOS on any active order to call 15 (police) or 1122 (rescue), or alert the HomeCare team, who can see your order and location.">
        <p className="more">
          <a href="/support">Contact support →</a>
        </p>
      </Section>
      <DownloadBand />
    </>
  );
}

export function AboutPage() {
  useTitle('About us');
  return (
    <>
      <Hero
        highlight="Making every home"
        rest="feel looked after"
        sub="HomeCare is a Pakistani startup bringing errands and trusted home help into one simple app, starting in Islamabad and Rawalpindi."
        cta={
          <a className="btn btn-light" href="/support">
            Contact us
          </a>
        }
      />
      <Section eyebrow="Our story" title="Why we started HomeCare">
        <div className="prose">
          <p>
            Everyday life runs on small errands and quick fixes: groceries for tonight, medicine for a parent, a leaking tap, an AC that gives up in June.
            Getting them done usually means leaving work, calling around, or letting a stranger into your home and hoping for the best.
          </p>
          <p>
            We built HomeCare so that anyone can get these things done from their phone, by people who are verified, at a price agreed up front. And so
            that riders and skilled workers in our cities can earn on their own schedule, with fair pay and customers who value their work.
          </p>
        </div>
      </Section>
      <Section tone="soft" eyebrow="What we believe" title="Our values">
        <Cards items={VALUES} />
      </Section>
      <Section eyebrow="The team" title="The people behind HomeCare" intro="A small team from the twin cities, building the app we wanted for our own families.">
        <Team people={TEAM} />
      </Section>
      <DownloadBand />
    </>
  );
}

export function SupportPage() {
  useTitle('Support');
  return (
    <>
      <Hero
        highlight="How can we"
        rest="help you?"
        sub="Answers to common questions, and a real person when you need one."
        cta={
          <a className="btn btn-light" href={`mailto:${CONTACT.email}`}>
            Email us
          </a>
        }
      />
      <Section eyebrow="Using the app" title="General">
        <FaqList items={FAQ.app} />
      </Section>
      <Section tone="soft" eyebrow="Customers" title="Errands and home services">
        <FaqList items={[...FAQ.errands, ...FAQ.home]} />
      </Section>
      <Section eyebrow="Partners" title="Riders and home professionals">
        <FaqList items={FAQ.earn} />
      </Section>
      <Section tone="soft" eyebrow="Contact" title="Still need help?" intro="In the app, open the order and use Report a problem. Or write to us and we will get back within one working day.">
        <div className="hero-cta">
          <a className="btn btn-primary" href={`mailto:${CONTACT.email}`}>
            {CONTACT.email}
          </a>
          {CONTACT.whatsapp ? (
            <a className="btn btn-outline" href={CONTACT.whatsapp}>
              WhatsApp
            </a>
          ) : null}
        </div>
      </Section>
    </>
  );
}
