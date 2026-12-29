import { Link } from 'react-router-dom';
import useTitle from '../../hooks/useTitle';
import Logo from '../../components/common/Logo';

export default function About() {
  useTitle('About');
  return (
    <>
      <section className="bg-navy py-16 text-center text-white"><div className="container-x flex flex-col items-center"><Logo tagline /><h1 className="mt-8 text-4xl font-extrabold !text-white">About GadgetHub</h1><p className="mt-3 text-lg text-brand-light">Everything Tech. One Hub.</p></div></section>
      <div className="container-x max-w-3xl py-12">
        <p className="text-lg leading-relaxed text-gray-700">GadgetHub is an electronics shopping destination focused on bringing customers quality gadgets, modern technology and convenient online shopping.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {[['Wide range', 'Smartphones, laptops, audio, gaming gear, chargers and more in one place.'], ['Transparent prices', 'Original price, discount and final price shown clearly, in Pakistani Rupees.'], ['Simple payment', 'Pay with Easypaisa or Cash on Delivery, and track every order online.']].map(([t, d]) => <div key={t} className="card p-5"><h2 className="font-bold">{t}</h2><p className="mt-1 text-sm text-gray-600">{d}</p></div>)}
        </div>
        <p className="mt-10 text-gray-600">GadgetHub is owned and run by Uzair. Have a question? <Link to="/contact" className="font-bold text-brand hover:underline">Get in touch</Link>.</p>
      </div>
    </>
  );
}
