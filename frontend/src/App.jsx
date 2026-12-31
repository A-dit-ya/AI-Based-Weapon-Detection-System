import React, { useState, useRef } from 'react';

const API_BASE_URL = 'https://ai-based-weapon-detection-system.onrender.com';

function App() {
  const [mode, setMode] = useState('image');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Results
  const [imageDetections, setImageDetections] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);

  // To draw image boxes
  const imageRef = useRef(null);
  const canvasRef = useRef(null);

  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
    setImageDetections(null);

    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }

    setVideoUrl(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return alert("Please select a file!");

    setIsProcessing(true);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      if (mode === 'image') {
        const response = await fetch(`${API_BASE_URL}/detect`, {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();
        setImageDetections(data.detections);
      } else {
        const response = await fetch(`${API_BASE_URL}/video`, {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const blob = await response.blob();

        if (videoUrl) {
          URL.revokeObjectURL(videoUrl);
        }

        setVideoUrl(URL.createObjectURL(blob));
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Error processing file. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Helper to draw boxes over the uploaded image
  const drawImageBoxes = (detections) => {
    const canvas = canvasRef.current;
    const img = imageRef.current;

    if (!canvas || !img || !detections) return;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    canvas.style.width = `${img.clientWidth}px`;
    canvas.style.height = `${img.clientHeight}px`;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;

    detections.forEach(det => {
      const [x1, y1, x2, y2] = det.bbox;

      ctx.strokeStyle = "#FF0000";
      ctx.lineWidth = 3 * scaleX;
      ctx.strokeRect(
        x1,
        y1,
        x2 - x1,
        y2 - y1
      );

      ctx.fillStyle = "#FF0000";
      ctx.font = `${16 * scaleX}px Arial`;

      ctx.fillText(
        `${det.label} (${Math.round(det.confidence * 100)}%)`,
        x1,
        y1 > 20 ? y1 - 5 : y1 + 20
      );
    });
  };

  return (
    <div style={{ padding: '40px', maxWidth: '800px', margin: 'auto', fontFamily: 'sans-serif' }}>
      <h1>Weapon Detection Engine</h1>

      {/* Mode Selector */}
      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={() => setMode('image')}
          style={{ fontWeight: mode === 'image' ? 'bold' : 'normal' }}
        >
          Image Detection
        </button>

        <button
          onClick={() => setMode('video')}
          style={{ marginLeft: '10px', fontWeight: mode === 'video' ? 'bold' : 'normal' }}
        >
          Video Detection
        </button>
      </div>

      {/* Upload Controls */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="file"
          accept={mode === 'image' ? "image/*" : "video/mp4,video/*"}
          onChange={handleFileChange}
        />

        <button
          onClick={handleUpload}
          disabled={isProcessing}
          style={{ marginLeft: '10px' }}
        >
          {isProcessing ? "Processing..." : "Analyze"}
        </button>
      </div>

      {/* Results View */}
      <div style={{ marginTop: '20px', position: 'relative' }}>

        {/* Image Results */}
        {mode === 'image' && selectedFile && !isProcessing && (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <img
              ref={imageRef}
              src={URL.createObjectURL(selectedFile)}
              alt="Upload preview"
              style={{ maxWidth: '100%', display: 'block' }}
              onLoad={() => imageDetections && drawImageBoxes(imageDetections)}
            />

            <canvas
              ref={canvasRef}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                pointerEvents: 'none'
              }}
            />
          </div>
        )}

        {/* Video Results */}
        {mode === 'video' && videoUrl && !isProcessing && (
          <video controls width="100%" src={videoUrl}>
            Your browser does not support the video tag.
          </video>
        )}
      </div>
    </div>
  );
}

export default App;