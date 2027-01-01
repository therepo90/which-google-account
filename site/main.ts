import { startAccountExample } from '../src/ui/account-example.ts';
import { byId } from '../src/ui/dom.ts';

startAccountExample();

const memory = byId<HTMLInputElement>('memory');
const choices = [
  { button: byId('without'), isOn: false },
  { button: byId('with'), isOn: true },
];

for (const { button, isOn } of choices) {
  button.addEventListener('click', () => {
    memory.checked = isOn;
    memory.dispatchEvent(new Event('change'));
    byId('extension').classList.toggle('on', isOn);
    for (const choice of choices) choice.button.ariaPressed = String(choice.isOn === isOn);
  });
}
