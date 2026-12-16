import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  Modal,
  SearchBox,
  Segmented,
  Select,
  Switch,
  Textarea,
} from '@/shared/ui';
import { useToast } from '@/shared/hooks';

/** Песочница UI-кита (только в dev: /_sandbox). */
export default function Sandbox() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState('a');
  const toast = useToast();
  return (
    <div className="stack">
      <Card className="row">
        <Button>Primary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button variant="icon" aria-label="icon">
          ★
        </Button>
        <Badge>Badge</Badge>
        <Chip pressed>Chip</Chip>
      </Card>
      <Card className="stack">
        <Input label="Input" required error="Ошибка" />
        <Select label="Select">
          <option>1</option>
        </Select>
        <Textarea label="Textarea" />
        <SearchBox value="" onChange={() => undefined} />
        <Switch label="Switch" checked={on} onChange={setOn} />
        <Segmented
          label="seg"
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ]}
        />
        <Button onClick={() => toast('Toast')}>Toast</Button>
        <Button onClick={() => setOpen(true)}>Modal</Button>
      </Card>
      <EmptyState title="Empty" hint="hint" />
      <Modal open={open} onClose={() => setOpen(false)} title="Modal">
        <Input label="Focus me" />
      </Modal>
    </div>
  );
}
