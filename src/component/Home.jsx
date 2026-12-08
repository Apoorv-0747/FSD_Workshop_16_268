import React from 'react';
import first from '../assets/first.png';

const Home = () => {
  return (
    <div>
      <h1>Eating two Banana Is Very Godd For Health</h1>
      <img
        src={first}
        alt="Homepage illustration"
        style={{ width: '1000px', height: 'auto', borderRadius: '16px' }}
      />
    </div>
  );
};

export default Home;