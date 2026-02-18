'use client';

import { useState, useEffect, useRef } from 'react';
import { Cloud, X, Loader2, Image as ImageIcon, Search, FolderOpen, Link2 } from 'lucide-react';

type ImageSource = 'cloudinary' | 'google' | 'onedrive' | 'manual';

interface ImagePickerProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  folder?: string;
}

export function ImagePicker({ value, onChange, label = 'Image', folder = 'will-napolini' }: ImagePickerProps) {
  const [source, setSource] = useState<ImageSource>('cloudinary');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [googleResults, setGoogleResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Environment variables
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
  const googleSearchEngineId = process.env.NEXT_PUBLIC_GOOGLE_SEARCH_ENGINE_ID;
  const microsoftClientId = process.env.NEXT_PUBLIC_MICROSOFT_CLIENT_ID;
  
  const uploadPreset = 'will-napolini';

  // Fetch Cloudinary images
  const fetchCloudinaryImages = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://res.cloudinary.com/${cloudName}/image/list/${folder}.json`
      );
      if (response.ok) {
        const data = await response.json();
        setImages(data.resources || []);
      } else {
        setImages([]);
      }
    } catch (error) {
      setImages([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Search Google Images
  const searchGoogleImages = async () => {
    if (!searchQuery.trim()) return;
    
    if (!googleApiKey || !googleSearchEngineId) {
      alert('Google API key not configured. Add NEXT_PUBLIC_GOOGLE_API_KEY and NEXT_PUBLIC_GOOGLE_SEARCH_ENGINE_ID to your .env.local file.');
      return;
    }
    
    setIsSearching(true);
    try {
      const response = await fetch(
        `https://www.googleapis.com/customsearch/v1?key=${googleApiKey}&cx=${googleSearchEngineId}&q=${encodeURIComponent(searchQuery)}&searchType=image&num=10`
      );
      const data = await response.json();
      
      if (data.items) {
        setGoogleResults(data.items);
      } else {
        setGoogleResults([]);
      }
    } catch (error) {
      console.error('Google search error:', error);
      alert('Failed to search Google Images. Check your API key.');
      setGoogleResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Open OneDrive picker
  const openOneDrivePicker = () => {
    // OneDrive SDK requires 'unsafe-eval' in CSP which is not secure
    // Show instructions instead
    alert('OneDrive integration requires setup:\n\n1. Register an app in Azure Portal\n2. Add NEXT_PUBLIC_MICROSOFT_CLIENT_ID to .env.local\n3. Update CSP headers to allow OneDrive SDK\n\nFor now, please manually copy your OneDrive image URL and paste it in the URL field.');
  };

  useEffect(() => {
    if (isOpen && source === 'cloudinary') {
      fetchCloudinaryImages();
    }
  }, [isOpen, source]);

  // Handle Cloudinary upload
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);
      formData.append('folder', folder);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: 'POST', body: formData }
      );

      const data = await response.json();
      if (data.secure_url) {
        onChange(data.secure_url);
        setIsOpen(false);
        fetchCloudinaryImages();
      } else {
        throw new Error(data.error?.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Make sure you have an unsigned upload preset named "will-napolini" in Cloudinary.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelect = (url: string) => {
    onChange(url);
    setIsOpen(false);
  };

  const sourceOptions = [
    { id: 'cloudinary', label: 'Cloudinary', icon: Cloud, color: 'text-blue-400' },
    { id: 'google', label: 'Google Images', icon: Search, color: 'text-red-400' },
    { id: 'onedrive', label: 'OneDrive', icon: FolderOpen, color: 'text-green-400' },
    { id: 'manual', label: 'Manual URL', icon: Link2, color: 'text-gray-400' },
  ];

  return (
    <div className="space-y-2">
      <label className="block text-xs text-gray-400">{label}</label>
      
      {/* Input with source selector */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-sm focus:border-accent-green focus:outline-none"
          />
        </div>
        
        {/* Source dropdown */}
        <select
          value={source}
          onChange={(e) => setSource(e.target.value as ImageSource)}
          className="px-2 py-2 rounded-lg bg-white/10 border border-white/10 text-sm"
        >
          {sourceOptions.map(opt => (
            <option key={opt.id} value={opt.id}>{opt.label}</option>
          ))}
        </select>
        
        {/* Open picker button */}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="px-3 py-2 rounded-lg bg-white/10 border border-white/10 hover:bg-white/20 transition-colors flex items-center gap-2 text-sm"
          title={`Pick from ${sourceOptions.find(s => s.id === source)?.label}`}
        >
          {source === 'cloudinary' && <Cloud className="w-4 h-4 text-blue-400" />}
          {source === 'google' && <Search className="w-4 h-4 text-red-400" />}
          {source === 'onedrive' && <FolderOpen className="w-4 h-4 text-green-400" />}
          {source === 'manual' && <Link2 className="w-4 h-4 text-gray-400" />}
        </button>
      </div>

      {/* Image Preview */}
      {value && (
        <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-white/5">
          <img
            src={value}
            alt="Preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      )}

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setIsOpen(false)} />
          
          <div className="relative w-full max-w-4xl max-h-[80vh] glass-card rounded-2xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                {source === 'cloudinary' && <Cloud className="w-5 h-5 text-blue-400" />}
                {source === 'google' && <Search className="w-5 h-5 text-red-400" />}
                {source === 'onedrive' && <FolderOpen className="w-5 h-5 text-green-400" />}
                {source === 'manual' && <Link2 className="w-5 h-5 text-gray-400" />}
                <h3 className="font-semibold">{sourceOptions.find(s => s.id === source)?.label}</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content based on source */}
            {source === 'cloudinary' && (
              <>
                {/* Upload Area */}
                <div className="p-4 border-b border-white/10">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-full py-4 rounded-xl border-2 border-dashed border-white/20 hover:border-blue-400/50 transition-colors flex flex-col items-center gap-2 disabled:opacity-50"
                  >
                    {isUploading ? (
                      <><Loader2 className="w-6 h-6 animate-spin" /><span className="text-sm">Uploading...</span></>
                    ) : (
                      <>
                        <ImageIcon className="w-6 h-6 text-gray-400" />
                        <span className="text-sm text-gray-400">Click to upload a new image</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Gallery */}
                <div className="flex-1 overflow-y-auto p-4">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-40">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : images.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                      <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                      <p className="text-sm">No images yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {images.map((image, index) => (
                        <button
                          key={image.public_id || index}
                          onClick={() => handleSelect(image.secure_url || image.url)}
                          className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-accent-green transition-colors group"
                        >
                          <img
                            src={image.secure_url || image.url}
                            alt={image.public_id}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {source === 'google' && (
              <>
                {/* Search */}
                <div className="p-4 border-b border-white/10">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && searchGoogleImages()}
                      placeholder="Search images..."
                      className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm focus:border-red-400 focus:outline-none"
                    />
                    <button
                      onClick={searchGoogleImages}
                      disabled={isSearching}
                      className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                    >
                      {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </button>
                  </div>
                  {(!googleApiKey || !googleSearchEngineId) && (
                    <p className="mt-2 text-xs text-yellow-500">
                      ⚠️ Google API not configured. Add API key to enable search.
                    </p>
                  )}
                </div>

                {/* Results */}
                <div className="flex-1 overflow-y-auto p-4">
                  {googleResults.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                      <Search className="w-8 h-8 mb-2 opacity-50" />
                      <p className="text-sm">Search for images</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {googleResults.map((item, index) => (
                        <button
                          key={index}
                          onClick={() => handleSelect(item.link)}
                          className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-accent-green transition-colors group"
                        >
                          <img
                            src={item.image?.thumbnailLink || item.link}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {source === 'onedrive' && (
              <div className="flex-1 flex flex-col items-center justify-center p-8">
                <FolderOpen className="w-16 h-16 text-green-400 mb-4" />
                <h3 className="text-lg font-medium mb-2">OneDrive File Picker</h3>
                <p className="text-sm text-gray-400 mb-4 text-center">
                  Select an image from your OneDrive
                </p>
                {!microsoftClientId && (
                  <p className="text-xs text-yellow-500 mb-4">
                    ⚠️ Microsoft Client ID not configured
                  </p>
                )}
                <button
                  onClick={openOneDrivePicker}
                  className="px-6 py-3 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors"
                >
                  Open OneDrive
                </button>
              </div>
            )}

            {source === 'manual' && (
              <div className="flex-1 flex flex-col items-center justify-center p-8">
                <Link2 className="w-16 h-16 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium mb-2">Manual URL</h3>
                <p className="text-sm text-gray-400 mb-4 text-center">
                  Paste any image URL directly in the input field above
                </p>
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  Close
                </button>
              </div>
            )}

            {/* Footer with source info */}
            <div className="p-3 border-t border-white/10 flex justify-center gap-4 text-xs text-gray-500">
              {sourceOptions.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setSource(opt.id as ImageSource)}
                  className={`flex items-center gap-1 px-2 py-1 rounded ${source === opt.id ? 'bg-white/10' : ''}`}
                >
                  <opt.icon className={`w-3 h-3 ${opt.color}`} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}