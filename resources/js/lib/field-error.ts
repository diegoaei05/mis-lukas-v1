type FieldErrorProps = {
    'aria-invalid'?: true;
    'aria-describedby'?: string;
};

/**
 * Marks a field as invalid and links it to the message shown by `InputError`.
 */
export function fieldErrorProps(errorId: string, message?: string | null): FieldErrorProps {
    return message ? { 'aria-invalid': true, 'aria-describedby': errorId } : {};
}
