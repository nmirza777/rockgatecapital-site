import Image from "next/image";
import { siteConfig } from "@/lib/siteConfig";
import { basePath } from "@/lib/basePath";

const name = "LIBF Certified Practitioner in Specialist Property Finance (CPSP) badge";

export default function CpspBadge() {
  const badge = (
    <Image
      className="adviser__badge"
      src={`${basePath}/libf-cpsp-badge.png`}
      alt={name}
      title={name}
      loading="lazy"
      width={84}
      height={84}
    />
  );

  if (!siteConfig.libfCpspVerifyUrl) return badge;

  return (
    <a
      href={siteConfig.libfCpspVerifyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="adviser__badge-link"
      aria-label={`Verify ${name} on Credly`}
    >
      {badge}
    </a>
  );
}
