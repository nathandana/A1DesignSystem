"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Button,
  ButtonContainer,
  Dialog,
  IconButton,
  Paragraph,
  Stack,
} from "./ui";

export function OutfitPreviewImage({
  src,
  photoLabel,
  wornOn,
  description: providedDescription,
  angle = "front",
  onUnavailable,
  controls,
}: {
  src: string;
  photoLabel?: string;
  wornOn?: string;
  description?: string;
  angle?: string;
  onUnavailable?: () => Promise<void>;
  controls?: ReactNode;
}) {
  const caption = photoLabel ?? "AI-generated outfit preview";
  const description =
    providedDescription ??
    photoLabel ??
    (wornOn
      ? "AI illustration of the outfit worn on " + wornOn
      : angle === "front"
        ? "Full-length AI preview of you wearing this outfit"
        : "Full-length " + angle + " view of you wearing this outfit");
  const zoomLabel = photoLabel
    ? "Zoom " + photoLabel.toLowerCase()
    : wornOn
      ? "Zoom outfit worn on " + wornOn
      : "Zoom outfit preview";
  const [view, setView] = useState<"actual" | "fit" | null>(null);
  const thumbnail = useRef<HTMLImageElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0.5, y: 0.5 });
  const viewportId = useId();
  const lastRecovery = useRef(0);
  function renewImage() {
    if (onUnavailable && Date.now() - lastRecovery.current > 60000) {
      lastRecovery.current = Date.now();
      void onUnavailable().catch(() => undefined);
    }
  }

  function openPreview(event: MouseEvent<HTMLButtonElement>) {
    const bounds = thumbnail.current?.getBoundingClientRect();
    point.current = { x: 0.5, y: 0.5 };
    const button = event.currentTarget.getBoundingClientRect();
    const onIcon =
      event.clientX >= button.left &&
      event.clientX <= button.right &&
      event.clientY >= button.top &&
      event.clientY <= button.bottom;
    if (bounds && event.detail > 0 && !onIcon) {
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) point.current = { x, y };
    }
    event.currentTarget.focus({ preventScroll: true });
    setView("actual");
  }

  function centerDetail() {
    const pane = viewport.current;
    if (!pane) return;
    pane.scrollLeft = point.current.x * pane.scrollWidth - pane.clientWidth / 2;
    pane.scrollTop =
      point.current.y * pane.scrollHeight - pane.clientHeight / 2;
  }

  useEffect(() => {
    if (view === "actual") centerDetail();
  }, [view, src]);

  const zoom = (
    <IconButton
      className="outfit-preview-open"
      icon={wornOn ? "search" : "zoom_in"}
      variant={wornOn ? "tertiary" : "secondary"}
      size={wornOn ? undefined : "sm"}
      label={zoomLabel}
      title={zoomLabel}
      aria-haspopup="dialog"
      onClick={openPreview}
    />
  );
  return (
    <>
      <figure
        className={
          "catalog-figure outfit-preview-figure" +
          (wornOn ? "" : " outfit-preview-lead")
        }
      >
        <div className="outfit-preview-frame">
          <div className="outfit-preview-media">
            <img
              ref={thumbnail}
              src={src}
              alt={description}
              fetchPriority={wornOn ? "auto" : "high"}
              loading={wornOn ? "lazy" : "eager"}
              onError={renewImage}
            />
            {!wornOn && (
              <Stack
                className="outfit-preview-actions"
                direction="row"
                gap={4}
                role="group"
                aria-label="Image controls"
              >
                {zoom}
                {controls}
              </Stack>
            )}
          </div>
        </div>
        {wornOn && (
          <Stack
            as="figcaption"
            direction="row"
            align="center"
            justify="between"
            gap={8}
          >
            <Paragraph as="span" size="sm" color="muted">
              {caption}
            </Paragraph>
            {zoom}
          </Stack>
        )}
      </figure>
      <Dialog
        open={view !== null}
        title={caption}
        aria-label={caption}
        size="xl"
        className="outfit-preview-dialog"
        initialFocusId={viewportId}
        onClose={() => setView(null)}
        footer={
          <ButtonContainer align="end">
            <Button
              variant="secondary"
              onClick={() => setView(view === "actual" ? "fit" : "actual")}
            >
              {view === "actual" ? "Fit image" : "Zoom in"}
            </Button>
            <Button variant="secondary" onClick={() => setView(null)}>
              Close preview
            </Button>
          </ButtonContainer>
        }
      >
        {view && (
          <div
            ref={viewport}
            id={viewportId}
            role="region"
            aria-label={photoLabel ?? "Outfit image"}
            tabIndex={0}
            className="outfit-preview-viewport"
            data-size={view}
          >
            <img
              src={src}
              alt={description}
              onLoad={view === "actual" ? centerDetail : undefined}
              onError={renewImage}
            />
          </div>
        )}
      </Dialog>
    </>
  );
}
