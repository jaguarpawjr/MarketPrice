import { Link } from 'react-router-dom'
import { Container, PageHeader } from '../components/Page'
import { usePageTitle } from '../lib/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <Container>
      <PageHeader title="We could not find that page">
        <p>The link may be wrong, or it may be for a commodity we do not cover yet.</p>
      </PageHeader>
      <Link to="/" className="btn btn-board">
        See latest prices
      </Link>
    </Container>
  )
}
