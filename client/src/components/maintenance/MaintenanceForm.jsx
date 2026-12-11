import { useState, useRef, useEffect } from 'react';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const MaintenanceForm = ({ onSubmit, isSubmitting }) => {
  const [formValues, setFormValues] = useState({
    title: '',
    description: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageFile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setImageFile(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP',
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrors((prev) => ({
        ...prev,
        image: 'Dung lượng ảnh tối đa là 5MB',
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: '' }));
    setImageFile(file);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (formValues.title.trim().length < 5) {
      nextErrors.title = 'Tiêu đề sự cố phải có ít nhất 5 ký tự';
    }
    if (formValues.description.trim().length < 10) {
      nextErrors.description = 'Mô tả chi tiết phải có ít nhất 10 ký tự';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append('title', formValues.title.trim());
    formData.append('description', formValues.description.trim());
    if (imageFile) {
      formData.append('image', imageFile);
    }

    const isSuccess = await onSubmit(formData);
    if (isSuccess) {
      setFormValues({ title: '', description: '' });
      handleRemoveImage();
    }
  };

  return (
    <form className="m6-card m6-form" onSubmit={handleSubmit} noValidate>
      <h2 className="m6-section-title">Gửi yêu cầu sửa chữa mới</h2>

      <div className="m6-form-group">
        <label htmlFor="maint-title">
          Tiêu đề sự cố <span className="m6-required">*</span>
        </label>
        <input
          id="maint-title"
          name="title"
          type="text"
          placeholder="Ví dụ: Vòi nước nhà vệ sinh bị rò rỉ"
          value={formValues.title}
          onChange={handleChange}
          aria-invalid={Boolean(errors.title)}
        />
        {errors.title && <p className="m6-error-text">{errors.title}</p>}
      </div>

      <div className="m6-form-group">
        <label htmlFor="maint-description">
          Mô tả chi tiết <span className="m6-required">*</span>
        </label>
        <textarea
          id="maint-description"
          name="description"
          rows="4"
          placeholder="Mô tả rõ vị trí hỏng hóc, tình trạng hiện tại và thời gian thuận tiện để thợ vào sửa..."
          value={formValues.description}
          onChange={handleChange}
          aria-invalid={Boolean(errors.description)}
        />
        {errors.description && <p className="m6-error-text">{errors.description}</p>}
      </div>

      <div className="m6-form-group">
        <label htmlFor="maint-image">Ảnh minh họa sự cố (tùy chọn, tối đa 5MB)</label>
        <input
          ref={fileInputRef}
          id="maint-image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
        />
        {errors.image && <p className="m6-error-text">{errors.image}</p>}

        {previewUrl && (
          <div className="m6-preview-wrapper">
            <img src={previewUrl} alt="Xem trước ảnh sự cố" className="m6-preview-img" />
            <button
              type="button"
              className="m6-btn m6-btn-outline"
              onClick={handleRemoveImage}
            >
              Xóa ảnh
            </button>
          </div>
        )}
      </div>

      <button type="submit" className="m6-btn m6-btn-primary" disabled={isSubmitting}>
        {isSubmitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu sửa chữa'}
      </button>
    </form>
  );
};

export default MaintenanceForm;
