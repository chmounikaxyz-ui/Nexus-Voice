import { Hero } from '@/components/landing/hero'
import {
  PersonalizationAndInnovation,
  Pipeline,
  ProblemAndAudience,
  Roadmap,
  ScenarioShowcase,
  SiteFooter,
} from '@/components/landing/sections'
import { SiteHeader } from '@/components/site-header'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <ProblemAndAudience />
        <Pipeline />
        <PersonalizationAndInnovation />
        <ScenarioShowcase />
        <Roadmap />
      </main>
      <SiteFooter />
    </>
  )
}
