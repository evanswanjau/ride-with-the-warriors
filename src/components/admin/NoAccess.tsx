import BackLink from './ui/BackLink';

/** An address of a page this person does not have, from an old link for example. */
export default function NoAccess() {
    return (
        <>
            <BackLink />
            <h1 className="ad-page-title">No access</h1>
            <p className="ov-none">You do not have access to this page. Ask the super admin.</p>
        </>
    );
}
