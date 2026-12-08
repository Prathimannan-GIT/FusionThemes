import React from 'react';
import Hero3D from '../components/home/Hero3D';
import CategoryOrbit from '../components/home/CategoryOrbit';
import FeaturedShowcase from '../components/home/FeaturedShowcase';

const Home = () => {
  return (
    <main className="fx-page-colorful min-h-screen">
      <Hero3D />
      <CategoryOrbit />
      <FeaturedShowcase />
    </main>
  );
};

export default Home;
