import React, { useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";
import { Upload, Candy, RefreshCw, Download, Image as ImageIcon, Sparkles, Wand2 } from 'lucide-react';

// Initialize the Gemini API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const App = () => {
  const [file, setFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [customInstruction, setCustomInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setGeneratedImage(null);
      setError(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const selectedFile = e.dataTransfer.files?.[0];
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setGeneratedImage(null);
      setError(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const generateCandyImage = async () => {
    if (!imagePreview) return;

    setLoading(true);
    setError(null);

    try {
      // Clean base64 string
      const base64Data = imagePreview.split(',')[1];
      const mimeType = imagePreview.split(';')[0].split(':')[1];

      let prompt = `
        AGGRESSIVELY reimagine this image as a world made 100% of candy, chocolate, and sweets. 
        DO NOT leave a single pixel of the original texture or material. 
        The result must look like a physical sculpture or mosaic made entirely of edible sweets.
        It is acceptable to deviate slightly from the original fine details to ensure the materials look thick and edible.

        MANDATORY TRANSFORMATIONS:
        - SKIN: MUST be replaced by a mosaic of beige M&Ms, smooth marzipan, or white chocolate buttons. NO REAL SKIN TEXTURE ALLOWED.
        - EYES: Use hard candies, jelly beans, or lollipops.
        - BROWS/LASHES: Use black licorice ropes or chocolate sprinkles.
        - HAIR: Must be thick spun sugar, cotton candy, or flowing caramel/chocolate syrup.
        - CLOTHES: Made of fruit roll-ups, sour belts, or candy wrappers.
        - BACKGROUND: A fantasy landscape of chocolate mountains, sugar clouds, or lollipop trees.
        
        The final image should look delicious, high-gloss, and completely artificial (made of food).
      `;

      if (customInstruction.trim()) {
        prompt += `\n\nAdditional user instructions: ${customInstruction}`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      });

      // Extract image from response
      // We expect the model to return an image in the parts
      let generatedBase64 = null;
      
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            generatedBase64 = part.inlineData.data;
            break;
          }
        }
      }

      if (generatedBase64) {
        setGeneratedImage(`data:image/png;base64,${generatedBase64}`);
      } else {
        // Fallback in case only text is returned (shouldn't happen with correct model/prompt)
        setError('לא הצלחנו לייצר את התמונה, אנא נסה שנית.');
        console.error('No image data found in response', response);
      }

    } catch (err) {
      console.error(err);
      setError('אירעה שגיאה בתהליך. אנא נסה שוב.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-pink-50 text-slate-800 font-sans" dir="rtl">
      {/* Header */}
      <header className="bg-white shadow-sm p-4 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-pink-500 p-2 rounded-full text-white">
              <Candy size={24} />
            </div>
            <h1 className="text-2xl font-bold text-pink-600">מפעל הממתקים</h1>
          </div>
          <div className="text-sm text-slate-500 hidden sm:block">
            מופעל על ידי Gemini 2.5 Flash
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
        
        <div className="text-center space-y-2 mb-8">
          <h2 className="text-3xl font-bold text-slate-800">הפוך את התמונה שלך למתוקה!</h2>
          <p className="text-slate-600 text-lg">העלה תמונה וראה אותה הופכת לעולם של שוקולד, סוכריות וליקריץ.</p>
        </div>

        {/* Upload Area */}
        {!imagePreview && (
          <div 
            className="border-4 border-dashed border-pink-200 rounded-3xl p-12 text-center cursor-pointer hover:bg-pink-100 transition-colors bg-white shadow-sm group"
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileChange} 
            />
            <div className="w-20 h-20 bg-pink-100 text-pink-500 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Upload size={32} />
            </div>
            <p className="text-xl font-medium text-slate-700">לחץ להעלאת תמונה</p>
            <p className="text-slate-500 mt-2">או גרור את הקובץ לכאן</p>
          </div>
        )}

        {/* Image Preview & Actions */}
        {imagePreview && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Original Image Card */}
              <div className="bg-white p-4 rounded-2xl shadow-md border border-pink-100 flex flex-col">
                <div className="flex items-center gap-2 mb-3 text-slate-500 font-medium">
                  <ImageIcon size={20} />
                  <span>המקור</span>
                </div>
                <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 flex-grow">
                  <img 
                    src={imagePreview} 
                    alt="Original" 
                    className="w-full h-full object-cover" 
                  />
                  <button 
                    onClick={() => {
                      setImagePreview(null);
                      setGeneratedImage(null);
                      setFile(null);
                      setCustomInstruction('');
                    }}
                    className="absolute top-2 right-2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
                    title="החלף תמונה"
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>

              {/* Generated Image Card */}
              <div className="bg-white p-4 rounded-2xl shadow-md border border-pink-100 flex flex-col">
                 <div className="flex items-center gap-2 mb-3 text-pink-600 font-medium">
                  <Sparkles size={20} />
                  <span>התוצאה המתוקה</span>
                </div>
                <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center flex-grow">
                  {loading ? (
                    <div className="text-center p-6">
                      <div className="animate-spin text-pink-500 mb-4 mx-auto w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full"></div>
                      <p className="text-slate-600 animate-pulse">מכין ממתקים...</p>
                    </div>
                  ) : generatedImage ? (
                    <>
                      <img 
                        src={generatedImage} 
                        alt="Candy Version" 
                        className="w-full h-full object-cover" 
                      />
                      <a 
                        href={generatedImage} 
                        download="candy-image.png"
                        className="absolute bottom-4 left-4 bg-white/90 text-pink-600 p-2 rounded-full shadow-lg hover:bg-white transition-transform hover:scale-105"
                        title="הורד תמונה"
                      >
                        <Download size={20} />
                      </a>
                    </>
                  ) : (
                    <div className="text-center text-slate-400 p-6">
                      <Candy size={48} className="mx-auto mb-2 opacity-20" />
                      <p>התמונה החדשה תופיע כאן</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Controls */}
            {!loading && !generatedImage && (
              <div className="max-w-xl mx-auto space-y-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100">
                  <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                    <Wand2 size={16} />
                    בקשות מיוחדות (אופציונלי)
                  </label>
                  <input
                    type="text"
                    value={customInstruction}
                    onChange={(e) => setCustomInstruction(e.target.value)}
                    placeholder="לדוגמא: להשתמש רק בשוקולד לבן, להוסיף סוכריות גומי..."
                    className="w-full p-3 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none transition-all"
                  />
                </div>

                <div className="flex justify-center">
                  <button
                    onClick={generateCandyImage}
                    className="bg-gradient-to-r from-pink-500 to-purple-500 text-white text-xl font-bold py-4 px-12 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-3 w-full sm:w-auto justify-center"
                  >
                    <Sparkles size={24} />
                    הפוך לממתקים
                  </button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center border border-red-100">
                {error}
              </div>
            )}
            
            {!loading && generatedImage && (
               <div className="flex justify-center">
               <button
                 onClick={generateCandyImage}
                 className="bg-white text-pink-500 border-2 border-pink-500 text-lg font-bold py-3 px-8 rounded-full shadow-sm hover:bg-pink-50 transition-all flex items-center gap-2"
               >
                 <RefreshCw size={20} />
                 נסה שוב
               </button>
             </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);