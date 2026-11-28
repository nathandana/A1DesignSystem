import React from 'react'
import { BackgroundBanner, SplitBanner } from './Banner.jsx'
import { Button } from '../../components/button/Button.jsx'

export default { title: 'Patterns/Billboards', parameters: { layout: 'fullscreen' } }
const image = '/examples/portfolio/img/YosemiteTunnel.jpg'
const actions = <><Button variant="secondary">Learn more</Button><Button>Explore</Button></>
export const Split = () => <SplitBanner title="Make room for what matters" description="A responsive hero with an image beside its content." imageSrc={image} imageAlt="Yosemite Valley" actions={actions} />
export const ImageFirst = () => <SplitBanner title="Find a new perspective" description="The image can appear before the content." imageSrc={image} imageAlt="Yosemite Valley" imagePosition="left" actions={actions} />
export const Background = () => <BackgroundBanner title="Explore the possibilities" description="A full-image background with a dark scrim." imageSrc={image} actions={actions} />
export const Centered = () => <BackgroundBanner title="Explore the possibilities" description="The same hero with centered content." imageSrc={image} contentAlign="center" actions={actions} />
export const SectionProperties = () => <BackgroundBanner title="A billboard with a surface" description="Section sizing, border and image properties can be configured." imageSrc={image} sectionProps={{ height: 'screen', surface: 'panel', backgroundImage: image, backgroundOverlay: 'darken', backgroundOverlayStrength: 'lg', inverse: true }} actions={actions} />
