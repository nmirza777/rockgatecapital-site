// Switches for the website enquiry form.
import { siteConfig } from "./siteConfig";

// True only in a private preview build: no Google Tag Manager and hidden from
// search engines.
export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";

// Where the form sends to. The environment value is used for local testing.
export const enquiryEndpoint =
  process.env.NEXT_PUBLIC_ENQUIRY_ENDPOINT || siteConfig.enquiryEndpoint;

// With no form service set up, the live site shows a "Contact us" button
// instead of the form, and the Privacy Policy is left as it was.
// NEXT_PUBLIC_PREVIEW_FORM=1 shows it anyway, to look at the design.
export const showEnquiryForm =
  Boolean(enquiryEndpoint) || process.env.NEXT_PUBLIC_PREVIEW_FORM === "1";
