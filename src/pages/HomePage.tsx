import Hero from './home27/Hero';
import { Give, HowItWorks, KeyDates, Register, RideDay, Riders, Routes, Strip, Why } from './home27/Sections';

/** The 2027 Home page: the photo hero, then the Route sections. */
const HomePage = () => (
    <>
        <Hero />
        <div className="k-root h27-page">
            <KeyDates />
            <Why />
            <Routes />
            <HowItWorks />
            <Strip />
            <RideDay />
            <Riders />
            <Give />
            <Register />
        </div>
    </>
);

export default HomePage;
