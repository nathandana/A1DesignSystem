import * as React from "react";
import type { SectionProps } from "../../components/section/Section";
export interface BannerProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  imageSrc?: string;
  /** Properties applied to the banner’s outer A1 Section. */
  sectionProps?: Omit<SectionProps, "children" | "className">;
  headingAs?: "h1" | "h2" | "h3";
  contentAlign?: "left" | "center" | "right";
  actions?: React.ReactNode;
  children?: React.ReactNode;
}
export interface SplitBannerProps extends BannerProps {
  imageAlt?: string;
  imagePosition?: "left" | "right";
}
export interface BackgroundBannerProps extends BannerProps {}
export declare function SplitBanner(props: SplitBannerProps): React.ReactElement;
export declare function BackgroundBanner(props: BackgroundBannerProps): React.ReactElement;
