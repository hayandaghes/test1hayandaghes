// News form handling
let currentNewsId = null;
let newsModal = null;
let deleteNewsModal = null;

// Initialize modals when DOM is ready
$(document).ready(function() {
    // Initialize modals only if elements exist
    const newsModalElement = document.getElementById('newsModal');
    const deleteNewsModalElement = document.getElementById('deleteNewsModal');
    
    if (newsModalElement) {
        newsModal = new bootstrap.Modal(newsModalElement);
    }
    if (deleteNewsModalElement) {
        deleteNewsModal = new bootstrap.Modal(deleteNewsModalElement);
    }
    
    // Show add news modal when button is clicked
    $('[data-bs-target="#newsModal"]').on('click', function() {
        currentNewsId = null;
        $('#newsForm')[0].reset();
        $('#newsImg').val('');
        $('#newsImagePreview').html('');
        $('#newsModalTitle').text('إضافة خبر جديد');
        if (newsModal) {
            newsModal.show();
        }
    });
});

// Edit news
$(document).on('click', '.edit-news', function() {
    const newsData = $(this).data('news');
    currentNewsId = $(this).data('id');
    
    // Fill the form with news data
    $('#newsH1').val(newsData.h1 || '');
    $('#newsP').val(newsData.p || '');
    $('#newsImg').val(newsData.img || '');
    
    // Show preview image if it exists
    if (newsData.img && newsData.img.trim() !== '') {
        $('#newsImagePreview').html(`
            <div class="mt-2 p-2 border rounded" style="display: inline-block;">
                <img src="/imgnews/${newsData.img}" alt="صورة الخبر" 
                     style="max-width: 250px; max-height: 200px; border-radius: 8px; display: block;">
                <small class="text-muted d-block mt-1">${newsData.img}</small>
            </div>
        `);
    } else {
        $('#newsImagePreview').html('');
    }
    
    // Reset file input
    $('#newsImageUpload').val('');
    
    $('#newsModalTitle').text('تعديل الخبر');
    if (newsModal) {
        newsModal.show();
    }
});

// Delete news
let newsToDelete = null;
$(document).on('click', '.delete-news', function() {
    newsToDelete = $(this).data('id');
    if (deleteNewsModal) {
        deleteNewsModal.show();
    }
});

$('#confirmDeleteNews').on('click', function() {
    if (newsToDelete !== null) {
        $.ajax({
            url: `/api/news/${newsToDelete}`,
            type: 'DELETE',
            success: function(response) {
                if (response.success) {
                    showNewsAlert('تم حذف الخبر بنجاح', 'success');
                    setTimeout(() => window.location.reload(), 1000);
                }
            },
            error: function() {
                showNewsAlert('حدث خطأ أثناء حذف الخبر', 'danger');
            }
        });
        if (deleteNewsModal) {
            deleteNewsModal.hide();
        }
    }
});

// Handle form submission
$('#newsForm').on('submit', function(e) {
    e.preventDefault();
    
    const formData = {
        img: $('#newsImg').val() || '',
        h1: $('#newsH1').val() || '',
        p: $('#newsP').val() || ''
    };
    
    const method = currentNewsId === null ? 'POST' : 'PUT';
    const url = currentNewsId === null ? '/api/news' : `/api/news/${currentNewsId}`;
    
    $.ajax({
        url: url,
        type: method,
        data: JSON.stringify(formData),
        contentType: 'application/json',
        success: function(response) {
            if (response.success) {
                showNewsAlert('تم حفظ الخبر بنجاح', 'success');
                if (newsModal) {
                    newsModal.hide();
                }
                setTimeout(() => window.location.reload(), 1000);
            }
        },
        error: function() {
            showNewsAlert('حدث خطأ أثناء حفظ الخبر', 'danger');
        }
    });
});

// Show alert message
function showNewsAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    
    $('.alerts-container').html(alertHtml);
    
    // Auto-hide alert after 5 seconds
    setTimeout(() => {
        $('.alert').alert('close');
    }, 5000);
}

// Close modal and reset form
$(document).ready(function() {
    const newsModalElement = document.getElementById('newsModal');
    if (newsModalElement && newsModal) {
        newsModalElement.addEventListener('hidden.bs.modal', function () {
            $('#newsForm')[0].reset();
            $('#newsImg').val('');
            $('#newsImagePreview').html('');
            currentNewsId = null;
        });
    }
});

// Handle news image upload
$(document).on('change', '#newsImageUpload', function(e) {
    const file = e.target.files[0];
    if (file) {
        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            showNewsAlert('يُسمح برفع ملفات الصور فقط (JPEG, JPG, PNG, WebP)', 'danger');
            $(this).val('');
            return;
        }
        
        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            showNewsAlert('حجم الملف كبير جداً. الحد الأقصى 5 ميجابايت', 'danger');
            $(this).val('');
            return;
        }
        
        // Show loading state
        const $preview = $('#newsImagePreview');
        $preview.html('<div class="text-muted"><i class="fas fa-spinner fa-spin"></i> جاري الرفع...</div>');
        
        const formData = new FormData();
        formData.append('newsImage', file);
        
        $.ajax({
            url: '/api/upload',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            success: function(response) {
                if (response.success && response.files.newsImage) {
                    $('#newsImg').val(response.files.newsImage);
                    $preview.html(`
                        <div class="mt-2 p-2 border rounded" style="display: inline-block;">
                            <img src="/imgnews/${response.files.newsImage}" alt="صورة الخبر" 
                                 style="max-width: 250px; max-height: 200px; border-radius: 8px; display: block;">
                            <small class="text-muted d-block mt-1">${response.files.newsImage}</small>
                        </div>
                    `);
                    showNewsAlert('تم رفع صورة الخبر بنجاح', 'success');
                } else {
                    showNewsAlert('حدث خطأ أثناء رفع صورة الخبر', 'danger');
                    $preview.html('');
                }
            },
            error: function(xhr) {
                const errorMsg = xhr.responseJSON?.error || 'حدث خطأ أثناء رفع صورة الخبر';
                showNewsAlert(errorMsg, 'danger');
                $preview.html('');
            }
        });
    }
});

