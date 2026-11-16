

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Đã có lỗi. Vui lòng thử lại.')
