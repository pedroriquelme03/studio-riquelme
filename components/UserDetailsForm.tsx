
import React, { useState } from 'react';
import { Client } from '../types';
import PhoneField from './PhoneField';
import { storedPhone, type PhoneCountry } from '../lib/phone';

interface UserDetailsFormProps {
  onBack: () => void;
  onSubmit: (client: Client) => void | Promise<void>;
}

const UserDetailsForm: React.FC<UserDetailsFormProps> = ({ onBack, onSubmit }) => {
  const [formData, setFormData] = useState<Client>({
    name: '',
    phone: '',
    email: '', // Mantido para compatibilidade, mas não será usado
    notes: '',
  });
  
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>('BR');
  const [errors, setErrors] = useState<Partial<Client>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Limpar erro do campo quando o usuário começar a digitar
    if (errors[name as keyof Client]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name as keyof Client];
        return newErrors;
      });
    }
  };

  const validate = (): { isValid: boolean; errors: Partial<Client> } => {
    const newErrors: Partial<Client> = {};
    if (!formData.name.trim()) newErrors.name = "Nome é obrigatório";

    if (!storedPhone(formData.phone, phoneCountry)) {
      newErrors.phone = 'Informe um telefone válido para o país selecionado.';
    }
    
    setErrors(newErrors);
    return { isValid: Object.keys(newErrors).length === 0, errors: newErrors };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isSubmitting) {
      return; // Prevenir múltiplos cliques
    }
    
    console.log('Formulário submetido', formData);
    
    const validation = validate();
    
    if (validation.isValid) {
      console.log('Validação passou, chamando onSubmit');
      setIsSubmitting(true);
      try {
        // Remover máscara do telefone antes de enviar
        const phoneStored = storedPhone(formData.phone, phoneCountry);
        const dataToSubmit = {
          ...formData,
          phone: phoneStored || formData.phone,
          email: '', // Email não é mais usado, mas mantido para compatibilidade com API
        };
        const result = onSubmit(dataToSubmit);
        // Se for uma Promise, aguardar
        if (result && typeof result === 'object' && 'then' in result) {
          await result;
        }
        // Se chegou aqui sem erro, o submit foi bem-sucedido
        // O estado será resetado quando o componente for desmontado ou quando houver erro
      } catch (error) {
        console.error('Erro ao submeter:', error);
        setIsSubmitting(false);
        // Re-throw para que o App.tsx possa tratar o erro também
        throw error;
      }
    } else {
      console.log('Validação falhou', validation.errors);
      // Scroll para o primeiro erro após um pequeno delay para garantir que os erros foram renderizados
      setTimeout(() => {
        const firstErrorField = Object.keys(validation.errors)[0];
        if (firstErrorField) {
          const element = document.getElementById(firstErrorField);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.focus();
          }
        }
      }, 100);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-surface-raised p-6 md:p-8 rounded-2xl border border-line shadow-xl">
      <h2 className="text-2xl font-bold gold-text mb-6">Seus Dados</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-zinc-200 mb-1">Nome Completo</label>
          <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} className="w-full bg-surface-overlay border border-line rounded-lg p-3 text-white focus:ring-gold focus:border-gold" />
          {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-zinc-200 mb-1">Telefone (WhatsApp)</label>
          <PhoneField
            id="phone"
            country={phoneCountry}
            onCountryChange={setPhoneCountry}
            value={formData.phone}
            onChange={(phone) => {
              setFormData((prev) => ({ ...prev, phone }));
              if (errors.phone) {
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.phone;
                  return next;
                });
              }
            }}
            required
          />
          {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone}</p>}
        </div>
        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-zinc-200 mb-1">Observações (opcional)</label>
          <textarea id="notes" name="notes" value={formData.notes} onChange={handleChange} rows={3} className="w-full bg-surface-overlay border border-line rounded-lg p-3 text-white focus:ring-gold focus:border-gold"></textarea>
        </div>
        <div className="flex flex-col gap-3 mt-8 border-t border-line pt-6">
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-gold hover:brightness-110 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Confirmando...
              </>
            ) : (
              'Confirmar Agendamento'
            )}
          </button>
          <button 
            type="button" 
            onClick={onBack} 
            disabled={isSubmitting}
            className="w-full bg-surface-muted hover:bg-surface-muted text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Voltar
          </button>
        </div>
      </form>
    </div>
  );
};

export default UserDetailsForm;
