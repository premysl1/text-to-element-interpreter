"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import createElementFrom from "./text-to-element-interpreter";

declare global {
  interface Window {
    createElementFrom: typeof createElementFrom;
  }
}

export default function Terminal() {
  const pre = useRef<HTMLPreElement>(null);
  const input = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();

    if (!input.current) {
      return;
    }

    const output = createElementFrom(input.current.value);

    console.log(output);

    (Array.isArray(output) ? output.reverse() : [output]).forEach(
      (outputPart) => {
        if (!(input.current && pre.current)) {
          return;
        }

        if (`error` in outputPart) {
          pre.current.textContent = JSON.stringify(output, null, 2);
        } else {
          pre.current.textContent = `${outputPart.outerHTML}\n${pre.current.textContent}`;
        }
      },
    );
  }

  useEffect(() => {
    window.createElementFrom = createElementFrom;
  }, []);

  return (
    <div id="Terminal">
      <form onSubmit={handleSubmit}>
        <input ref={input} type="text" />
        <button type="submit">Create</button>
      </form>
      <pre ref={pre}></pre>
    </div>
  );
}
