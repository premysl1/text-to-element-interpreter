'use client';

import { useEffect } from 'react';
import {createElementFrom, buildTreeFrom, constructTreeFrom, tokenize, validate} from './text-to-element-interpreter';

export default function Showcase() {
  useEffect(() => {
    //window.buildTreeFrom = buildTreeFrom;
    //window.constructTreeFrom = constructTreeFrom;
    window.tokenize = tokenize;
    window.validate = validate;
    window.createElementFrom = createElementFrom; 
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
