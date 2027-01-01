import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
import { SatyamLogo } from '@/components/brand/SatyamLogo';

export function Footer() {
  return (
    <footer className="bg-[#081E26] text-white border-t border-[#0E4D5C]">
      <div className="container-custom py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/15">
          <div>
            <div className="mb-4">
              <SatyamLogo variant="footer" dark href="/" />
            </div>
            <p className="text-sm text-[#D4ECF2] leading-relaxed">
              Practical agricultural intelligence for Indian farmers, extension experts, and platform operations — combining crop screening, weather forecasts, mandi rates, and organized farm records.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#9EC9D2] mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm text-[#E6F1F3]">
              <li><Link href="/solutions" className="hover:text-white hover:underline">Solutions</Link></li>
              <li><Link href="/features" className="hover:text-white hover:underline">AI Features</Link></li>
              <li><Link href="/impact" className="hover:text-white hover:underline">Our Approach</Link></li>
              <li><Link href="/login" className="hover:text-white hover:underline">Sign In</Link></li>
              <li><Link href="/register" className="hover:text-white hover:underline">Create Account</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#9EC9D2] mb-4">Resources & Legal</h3>
            <ul className="space-y-2.5 text-sm text-[#E6F1F3]">
              <li><Link href="/about" className="hover:text-white hover:underline">About Us</Link></li>
              <li><Link href="/help" className="hover:text-white hover:underline">Help & FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-white hover:underline">Contact Support</Link></li>
              <li><Link href="/privacy" className="hover:text-white hover:underline">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white hover:underline">Terms of Use</Link></li>
              <li><Link href="/account/delete" className="hover:text-white hover:underline">Delete Account</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#9EC9D2] mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-[#E6F1F3]">
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#9EC9D2] shrink-0" />
                <span>info@satyamagrotech.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#9EC9D2] shrink-0" />
                <span>+91 9284456077</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#9EC9D2] shrink-0 mt-0.5" />
                <span>Pune, Maharashtra, India</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-[#B4D3DA]">
          <p>© {new Date().getFullYear()} Satyam Agrotech. All rights reserved.</p>
          <p>AI outputs provide preliminary guidance only. Confirm critical field decisions with your local KVK or agronomist.</p>
        </div>
      </div>
    </footer>
  );
}
