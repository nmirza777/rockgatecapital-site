"use client";

import { useEffect } from "react";
import { keepClickIdsOn } from "@/lib/clickIds";

// Applies lib/clickIds.js to every link on the page.
export default function ClickIdLinks() {
  useEffect(() => keepClickIdsOn(document), []);
  return null;
}
