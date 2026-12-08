import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, FileSpreadsheet } from 'lucide-react';
import VerdelerLabel from './VerdelerLabel';
import html2canvas from 'html2canvas';
import { exportSingleVerdelerToExcel } from '../lib/excelExport';

interface PrintLabelProps {
  verdeler: any;
  projectNumber: string;
  logo: string;
  projectLocation?: string;
}

const PrintLabel: React.FC<PrintLabelProps> = ({ verdeler, projectNumber, logo, projectLocation }) => {
  const [showModal, setShowModal] = useState(false);
  const labelRef = useRef<HTMLDivElement>(null);

  const handlePrint = async () => {
    if (!labelRef.current) return;

    try {
      const canvas = await html2canvas(labelRef.current, {
        scale: 4,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        allowTaint: true,
        width: labelRef.current.offsetWidth,
        height: labelRef.current.offsetHeight
      });

      // Create a new window for printing
      const printWindow = window.open('', '_blank');
      if (!printWindow) return;

      // Add the canvas as an image to the new window
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Print Label</title>
            <style>
              @page {
                size: 152.4mm 101.6mm landscape;
                margin: 5mm;
              }
              * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
              html, body {
                width: 100%;
                height: 100%;
                margin: 0;
                padding: 0;
              }
              body {
                display: flex;
                align-items: center;
                justify-content: center;
                background: white;
              }
              img {
                max-width: 100%;
                max-height: 100%;
                width: auto;
                height: auto;
                display: block;
              }
            </style>
          </head>
          <body>
            <img src="${canvas.toDataURL('image/png')}" alt="Verdeler Label" />
            <script>
              setTimeout(() => {
                window.print();
              }, 500);
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (error) {
      console.error('Error generating label image:', error);
    }
  };

  const handleExportToExcel = () => {
    exportSingleVerdelerToExcel(verdeler, projectNumber);
    setShowModal(false);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setShowModal(false);
    }
  };

  const ModalContent = () => (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center"
      style={{ zIndex: 999999 }}
      onClick={handleBackdropClick}
    >
      <div
        className="bg-white text-black p-8 rounded-lg shadow-lg w-[600px] max-h-[90vh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setShowModal(false)}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
        >
          <X size={24} />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold mb-2">Label Voorbeeldweergave</h2>
          <p className="text-gray-600">Controleer de gegevens voordat je print</p>
        </div>

        <div className="border border-gray-200 rounded-lg p-4 mb-6">
          <div ref={labelRef} className="bg-white">
            <VerdelerLabel
              verdeler={verdeler}
              projectNumber={projectNumber}
              logo={logo}
              projectLocation={projectLocation}
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          <button
            onClick={handleExportToExcel}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 flex items-center space-x-2"
            title="Download Excel bestand voor M-Print Pro"
          >
            <FileSpreadsheet size={16} />
            <span>Export voor M-Print Pro</span>
          </button>

          <div className="flex space-x-4">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              Annuleren
            </button>
            <button
              onClick={handlePrint}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center space-x-2"
            >
              <Printer size={16} />
              <span>Print Label</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="btn-secondary flex items-center space-x-2"
        title="Print label"
      >
        <Printer size={16} />
        <span>Print Label</span>
      </button>

      {showModal && createPortal(<ModalContent />, document.body)}
    </>
  );
};

export default PrintLabel;