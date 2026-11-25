'use client';

import { useEffect } from 'react';
import {makeElementFrom, buildTreeFrom, constructTreeFrom, tokenize} from './text-to-element-interpreter';

export default function Showcase() {
  useEffect(() => {
    window.makeElementFrom = makeElementFrom;
    window.buildTreeFrom = buildTreeFrom;
    window.constructTreeFrom = constructTreeFrom;
    window.tokenize = tokenize;
  });

  return (
    <main>
      <hgroup>
        <h1>Text-to-Element-Interpreter</h1>
        <p>
          Write a single line of text to create a HTML element with classes and
          attributes.
        </p>
      </hgroup>
      <section>
        <h2>Output</h2>
      </section>
    </main>
  );
}
