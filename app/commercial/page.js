import Image from "next/image";
import EnquiryForm from "@/components/EnquiryForm";
import styles from "./commercial.module.css";
import { siteConfig, telHref } from "@/lib/siteConfig";
import { showEnquiryForm } from "@/lib/enquiryForm";
import { basePath } from "@/lib/basePath";
import CpspBadge from "@/components/CpspBadge";

// All wording on this page is copied from the homepage.
const TITLE = "Commercial Property Finance | Rockgate Capital Ltd";
const DESCRIPTION =
  "Owner-occupied premises, semi-commercial property and investment purchases, subject to lender criteria.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "https://rockgatecapital.co.uk/commercial" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "https://rockgatecapital.co.uk/commercial",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og-image.png"] },
};

const TICKS = [
  "A named contact throughout",
  "Clear next steps and realistic timescales",
  "Careful preparation of every case",
];

const STEPS = [
  [
    "Understand your objectives",
    "The property, your circumstances, the purpose of the borrowing and the deadline.",
  ],
  [
    "Research suitable options",
    "Assess appropriate lenders, products and structures available to us for your circumstances.",
  ],
  [
    "Recommend and arrange",
    "Explain the proposed route, prepare the case carefully and keep you informed through to completion.",
  ],
];

const ANSWERS = [
  [
    "Clear recommendations",
    "We explain the proposed solution, why it may be suitable, the key costs and the important conditions.",
  ],
  [
    "Transparent process",
    "Clear next steps, realistic timescales and an explanation of what is still subject to lender assessment or approval.",
  ],
  [
    "Careful case management",
    "We identify gaps early, present the relevant facts clearly and stay close to the case as it progresses.",
  ],
];

const RISK_WARNING =
  "Your property may be repossessed if you do not keep up repayments on your mortgage.";

export default function Commercial() {
  // Without the form, both contact buttons go to the homepage contact section.
  const contactHref = showEnquiryForm ? "#enquire" : `${basePath}/#contact`;

  return (
    <main id="main-content">
      <section className={styles.hero}>
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <div className={styles.label}>Commercial</div>
            <h1 className={`headline ${styles.title}`}>
              Specialist property finance, arranged properly.
            </h1>
            <p className={styles.lead}>{DESCRIPTION}</p>
            <ul className={styles.ticks}>
              {TICKS.map((tick) => (
                <li key={tick}>
                  <svg viewBox="0 0 22 22" aria-hidden="true">
                    <path d="M4 12l5 5L18 6" fill="none" stroke="currentColor" strokeWidth="2.4" />
                  </svg>
                  <span>{tick}</span>
                </li>
              ))}
            </ul>
          </div>

          {showEnquiryForm ? (
            <div className={styles.card} id="enquire">
              <h2 className={styles.cardTitle}>Tell us what you are trying to achieve.</h2>
              <div className={styles.formArea}>
                <EnquiryForm />
              </div>
              <p className={styles.note}>
                We use enquiry information to respond to you and assess the next step. Read our{" "}
                <a href={`${basePath}/privacy`}>Privacy Policy</a>.
              </p>
              <p className={styles.note}>
                Please do not send bank statements, identity documents or other sensitive
                information by ordinary email until a secure method has been agreed.
              </p>
              <p className={`risk-warning-banner ${styles.warning}`}>{RISK_WARNING}</p>
            </div>
          ) : (
            <div className={styles.card}>
              <a className="button button--accent" href={contactHref}>
                Contact us
              </a>
              <p className={`risk-warning-banner ${styles.warning}`}>{RISK_WARNING}</p>
            </div>
          )}
        </div>
      </section>

      <section className={`content-section ${styles.approach}`}>
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Advice built around the case, not the product.</h2>
            <p className="section-copy">
              We start with your objectives and circumstances, then assess the property, timescale
              and relevant lender criteria. For regulated mortgages we provide advice and
              recommendations; across specialist finance we identify and arrange appropriate routes
              within the services and permissions available to us.
            </p>
          </div>
          <ol className={styles.steps}>
            {STEPS.map(([title, text], index) => (
              <li key={title}>
                <h3>
                  {index + 1}. {title}
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="content-section adviser">
        <div className="container adviser__grid">
          <div className="adviser__media">
            <div className="adviser__photo">
              <Image
                src={`${basePath}/advisor.jpg`}
                alt="Naveed Mirza, Founder and Director of Rockgate Capital"
                loading="lazy"
                width={1122}
                height={1402}
              />
            </div>
            <div className="adviser__badges">
              <a
                href={siteConfig.libfBadgeVerifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="adviser__badge-link"
                aria-label="Verify LIBF Certified Mortgage Adviser badge on Credly"
              >
                <Image
                  className="adviser__badge"
                  src={`${basePath}/libf-badge.png`}
                  alt="LIBF Certified Mortgage Adviser badge — click to verify on Credly"
                  loading="lazy"
                  width={84}
                  height={84}
                />
              </a>
              <CpspBadge />
            </div>
          </div>
          <div className="adviser__content">
            <div className="section-label">Who you&apos;re working with</div>
            <h2 className="section-title">Naveed Mirza <span className="adviser__letters">CeMAP, CPSP, BEng</span></h2>
            <p className="adviser__role">Founder &amp; Director</p>
            <p className="adviser__credential">
              CeMAP and CPSP qualified through the London Institute of Banking &amp; Finance (LIBF)
            </p>
            <p>
              Naveed founded Rockgate Capital after 25 years in property development, as a landlord
              and developer in his own right — heavy rebuilds, large extensions and renewable
              energy installations among them. That hands-on experience shapes every case he takes
              on.
            </p>
            <p>
              He works personally with each client from the first conversation through to
              completion, combining practical property knowledge with the regulated advice and
              careful preparation every case deserves.
            </p>
          </div>
        </div>
      </section>

      <section className="content-section expect">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Plain answers, specific next steps.</h2>
            <p className="section-copy">
              You should understand why a route is being considered, what it is likely to cost and
              what could affect the outcome. We keep the advice and the process clear.
            </p>
          </div>
          <div className={styles.answers}>
            {ANSWERS.map(([title, text]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={`container ${styles.ctaInner}`}>
          <div>
            <h2>Let&apos;s find the right route forward.</h2>
            <p>
              Tell us what you are looking to achieve. We&apos;ll explain how we may be able to
              help, what we need to assess and the next practical step.
            </p>
          </div>
          <div className={styles.ctaActions}>
            <a className="button button--primary" href={contactHref}>
              Contact us
            </a>
            <a className={`button ${styles.call}`} href={telHref()}>
              Call <span>{siteConfig.telephoneDisplay}</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
