import { useNavigate } from 'react-router-dom';
import { Sheet, TagButton } from '../../kit';

interface Props {
    /** The ride that has just finished. */
    year: number;
    /** Called once, however the prompt is closed; the caller remembers it. */
    onDismiss: () => void;
}

const FeedbackPromptModal = ({ year, onDismiss }: Props) => {
    const navigate = useNavigate();

    return (
        <Sheet title="How was your ride?" onClose={onDismiss}>
            <p>
                Thank you for being part of Ride With The Warriors {year}. Whether you rode, cheered, sponsored or
                organised, tell us how it went. It takes less than a minute.
            </p>
            <TagButton full onClick={() => { onDismiss(); navigate('/feedback'); }}>Share Feedback</TagButton>
            <TagButton variant="outline" full onClick={onDismiss}>Maybe Later</TagButton>
        </Sheet>
    );
};

export default FeedbackPromptModal;
