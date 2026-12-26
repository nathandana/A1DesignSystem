import { LoadingState } from "../components/LoadingState";
import { Section } from "../components/ui";

export default function Loading() {
  return (
    <Section as="main" id="main" padding="md">
      <LoadingState title="Opening Vermont Professor" />
    </Section>
  );
}
