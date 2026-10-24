import style from './styles/main.module.css';
import Input from './input';

export default function Showcase() {
  return (
    <div className="w_80">
      <main>
        <hgroup>
          <h1 className={style.red}>Text-to-Element-Interpreter</h1>
          <p>Write a single line of text to create a HTML element with classes and attributes.</p>
        </hgroup>
        <Input/>
        <section>
          <h2>Output</h2>
          <ul>
            <li></li>
          </ul>
        </section>
      </main>
    </div>
  );
}
