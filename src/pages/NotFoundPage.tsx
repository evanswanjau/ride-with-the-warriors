import Layout from '../components/layout/Layout';
import { PAGES27 } from '../data/highlights';
import { Card, Em, TagLink, TextLink } from '../kit';
import PageHero from './page27/PageHero';

/** Any address the site does not have: a short page in the 2027 look. PageTitle keeps it out of search. */
const NotFoundPage = () => (
    <Layout isFullWidth>
        <div data-testid="not-found">
            <PageHero
                photo={PAGES27.peloton}
                position="50% 50%"
                eyebrow="Page Not Found"
                title={<>Wrong <Em>Turn</Em></>}
                aside={(
                    <Card edge>
                        <p>This page does not exist.</p>
                        <TagLink to="/" full variant="main">Back to Home</TagLink>
                        <p>Looking for something? <TextLink to="/contact">Contact us</TextLink></p>
                    </Card>
                )}
            />
        </div>
    </Layout>
);

export default NotFoundPage;
