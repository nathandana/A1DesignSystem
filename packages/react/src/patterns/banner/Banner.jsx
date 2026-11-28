"use client";

import { ButtonContainer } from "../../components/button-container/ButtonContainer.jsx";
import { Figure } from "../../components/figure/Figure.jsx";
import { Grid } from "../../components/grid/Grid.jsx";
import { Heading } from "../../components/heading/Heading.jsx";
import { Paragraph } from "../../components/paragraph/Paragraph.jsx";
import { Section } from "../../components/section/Section.jsx";
import { Stack } from "../../components/stack/Stack.jsx";
import { normalizePatternReactItems } from "../patternReact.jsx";

function BannerContent({ type, eyebrow, title, description, children, actions, contentAlign = "left", headingAs = "h1" }) {
  const normalized = normalizePatternReactItems(type, "actions", actions);
  const alignment = ["left", "center", "right"].includes(contentAlign) ? contentAlign : "left";
  return <Stack gap={24} style={{ textAlign: alignment }}>
    {eyebrow && <Paragraph size="sm" weight="semibold">{eyebrow}</Paragraph>}
    <Heading as={["h1", "h2", "h3"].includes(headingAs) ? headingAs : "h1"} type="display" size={{ xs: "lg", lg: "xl" }} textWrap="balance">{title}</Heading>
    {description && <Paragraph size={{ xs: "md", lg: "lg" }}>{description}</Paragraph>}
    {children}
    {normalized.length > 0 && <ButtonContainer align={alignment === "left" ? "start" : alignment === "right" ? "end" : "center"}>{normalized}</ButtonContainer>}
  </Stack>;
}

/** Hero banner with equal text and image columns that stack on narrow screens. */
export function SplitBanner({ title, eyebrow, description, imageSrc, imageAlt = "", imagePosition = "right", contentAlign = "left", headingAs, children, actions, sectionProps, ...rest }) {
  const content = <BannerContent type="SplitBanner" {...{ title, eyebrow, description, children, actions, headingAs, contentAlign }} />;
  const media = <Figure src={imageSrc} alt={imageAlt} aria-hidden={imageAlt ? undefined : true} aspectRatio="4:3" radius="lg" />;
  return <Section {...rest} height="hero" padding={{ xs: "md", lg: "lg" }} contentWidth="xl" surface="panel" {...sectionProps}>
    <Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center">
      {imagePosition === "left" ? <>{media}{content}</> : <>{content}{media}</>}
    </Grid>
  </Section>;
}

/** Hero banner with a decorative background and dark scrim. */
export function BackgroundBanner({ title, eyebrow, description, imageSrc, contentAlign = "left", headingAs, children, actions, sectionProps, ...rest }) {
  return <Section {...rest} height="hero" padding={{ xs: "md", lg: "lg" }} contentWidth="xl"
    backgroundImage={imageSrc} backgroundOverlay="darken" backgroundOverlayStrength="lg" inverse
    style={{ ...rest.style, backgroundColor: "var(--component-section-background-overlay-darken)", "--semantic-color-text-default": "var(--base-color-neutral-0)" }} {...sectionProps}>
    <BannerContent type="BackgroundBanner" {...{ title, eyebrow, description, children, actions, contentAlign, headingAs }} />
  </Section>;
}
