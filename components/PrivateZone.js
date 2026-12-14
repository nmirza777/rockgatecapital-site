"use client";

import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { keepClickIdsOn } from "@/lib/clickIds";

// Renders its children inside a "closed shadow root": a sealed part of the page
// that other scripts, including Google tags, cannot read. Used for the booking
// assistant, where visitors type their name and contact details. It looks the
// same because the site's stylesheets are copied inside.
const containers = new WeakMap();

export default function PrivateZone({ children }) {
  const [container, setContainer] = useState(null);

  const attach = useCallback((host) => {
    if (!host) return;
    let inner = containers.get(host);
    if (!inner) {
      const root = host.attachShadow({ mode: "closed" });
      document
        .querySelectorAll('link[rel="stylesheet"], style')
        .forEach((node) => root.appendChild(node.cloneNode(true)));
      inner = document.createElement("div");
      root.appendChild(inner);
      keepClickIdsOn(inner); // the page-wide watcher cannot see inside here
      containers.set(host, inner);
    }
    setContainer(inner);
  }, []);

  return <div ref={attach}>{container && createPortal(children, container)}</div>;
}
