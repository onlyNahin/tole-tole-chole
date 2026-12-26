
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMembers } from '../services/useMembers';
import { UserProfile } from '../types';
import { useSiteConfig } from '../SiteConfigContext';

// Access the global L variable from Leaflet script in index.html
declare const L: any;

const RAJSHAHI_CENTER = [24.3745, 88.6042];

const LocationView: React.FC = () => {
  const { profiles, loading, error } = useMembers();
  const navigate = useNavigate();
  const { isDark } = useSiteConfig();
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (typeof L === 'undefined' || !mapContainerRef.current) {
      setMapFailed(true);
      return;
    }
    setMapFailed(false);
    const map = L.map(mapContainerRef.current, {
      center: RAJSHAHI_CENTER,
      zoom: 13,
      zoomControl: false,
      attributionControl: false
    });
    mapInstanceRef.current = map;
    L.control.attribution({ prefix: false }).addTo(map);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    });
    tiles.on('tileerror', () => setMapFailed(true));
    tiles.addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(mapContainerRef.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [retry]);

  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleRecenter = () => {
      mapInstanceRef.current?.setView(RAJSHAHI_CENTER, 13, { animate: true });
      setSelectedUser(null);
  };

  return (
    <div className="flex flex-col h-full relative overflow-hidden md:rounded-3xl bg-gray-100 dark:bg-gray-900">
      
      {/* Map Header Overlay */}
      <div className="absolute top-0 left-0 w-full z-[400] p-4 bg-gradient-to-b from-white/90 to-transparent dark:from-surface-dark/90 pointer-events-none">
         <div className="flex justify-between items-start pointer-events-auto">
             <div>
                <h1 className="text-2xl font-display font-bold text-gray-800 dark:text-white flex items-center gap-2">
                    <span className="material-icons-round text-primary">location_on</span>
                    কাছাকাছি মানুষজন
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">রাজশাহীর আশেপাশে আপনার ম্যাচ খুঁজুন</p>
             </div>
             
             {/* Map Controls */}
             <div className="flex flex-col gap-2 bg-white dark:bg-surface-dark rounded-xl shadow-lg p-1 border border-gray-100 dark:border-gray-700">
                <button onClick={handleZoomIn} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-300 transition-colors">
                    <span className="material-icons-round">add</span>
                </button>
                <button onClick={handleZoomOut} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-300 transition-colors">
                    <span className="material-icons-round">remove</span>
                </button>
                <div className="h-px bg-gray-200 dark:bg-gray-700 mx-2"></div>
                <button onClick={handleRecenter} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-primary transition-colors" title="Reset View">
                    <span className="material-icons-round">my_location</span>
                </button>
             </div>
         </div>
      </div>

      {/* Leaflet Map Container */}
      <div id="map" ref={mapContainerRef} className={`flex-1 w-full h-full z-0 ${isDark ? '[&_.leaflet-tile-pane]:[filter:invert(1)_hue-rotate(180deg)_brightness(.85)]' : ''}`}></div>
      {mapFailed && (
        <div role="alert" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white p-3 rounded-xl shadow-lg text-center">
          ম্যাপ লোড করতে সমস্যা হচ্ছে।
          <button className="block mx-auto font-bold text-primary" onClick={() => {
            if (typeof L === 'undefined') window.location.reload();
            else setRetry(n => n + 1);
          }}>আবার চেষ্টা করুন</button>
        </div>
      )}

      <section className="absolute bottom-8 left-4 bg-white rounded-xl p-3 max-h-48 overflow-auto z-[450]">
        <h2 className="font-bold">Sharing Rajshahi as their city</h2>
        {error || (loading ? 'Loading...' : !profiles.some(p => p.location) && 'No members sharing yet.')}
        {profiles.filter(p => p.location).map(p => <button className="block" key={p.id} onClick={() => setSelectedUser(p)}>{p.name}</button>)}
      </section>
      {selectedUser && (
        <div className="absolute bottom-8 left-4 right-4 z-[500] animate-float-up">
           <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-2xl border border-gray-100 dark:border-gray-700 flex items-center gap-4 relative max-w-md mx-auto">
              <button 
                onClick={() => setSelectedUser(null)} 
                className="absolute top-2 right-2 text-gray-400 hover:text-red-500 p-1"
              >
                  <span className="material-icons-round text-lg">close</span>
              </button>
              
              <div onClick={() => navigate(`/app/profile`)} className="cursor-pointer">
                  <img src={selectedUser.image} className="w-16 h-16 rounded-full object-cover border-2 border-primary shadow-sm" alt={selectedUser.name} />
              </div>
              
              <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-lg text-gray-800 dark:text-white truncate flex items-center gap-1">
                      {selectedUser.name}, {selectedUser.age}
                      {selectedUser.isVerified && <span className="material-icons-round text-blue-500 text-sm">verified</span>}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 truncate flex items-center gap-1">
                      <span className="material-icons-round text-[10px]">place</span>
                      {selectedUser.location}
                  </p>
                  <div className="flex gap-2">
                      <button 
                        onClick={() => navigate(`/app/chat/${selectedUser.id}`)}
                        className="flex-1 bg-primary text-white text-xs font-bold py-2 rounded-lg shadow hover:bg-primary-dark transition-colors flex items-center justify-center gap-1"
                      >
                         <span className="material-icons-round text-sm">chat</span> মেসেজ
                      </button>
                      <button className="p-2 bg-pink-50 dark:bg-pink-900/20 text-pink-500 rounded-lg hover:bg-pink-100 dark:hover:bg-pink-900/40 transition-colors">
                          <span className="material-icons-round text-lg">favorite</span>
                      </button>
                  </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default LocationView;
