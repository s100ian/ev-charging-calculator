import React, { useId, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import {
  type Car,
  getCarName,
  isCarNameTaken,
  MAX_CAR_NAME_LENGTH,
  normalizeCarName,
} from "../utils/cars";
import Dialog from "./Dialog";

interface EditCarDialogProps {
  car: Car;
  cars: Car[];
  onRename: (name: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Renames a car, or deletes it after a confirmation unless it is the only one. */
const EditCarDialog: React.FC<EditCarDialogProps> = ({
  car,
  cars,
  onRename,
  onDelete,
  onClose,
}) => {
  const { t } = useLanguage();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(car.name);
  const [isDeleting, setIsDeleting] = useState(false);
  const editedCar = { id: car.id, name: normalizeCarName(name) };
  const isTaken = isCarNameTaken(cars, editedCar);
  const close = () => dialogRef.current!.close();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enter submits too, so a disabled button is not enough
    if (isTaken) return;

    onRename(editedCar.name);
    close();
  };

  const handleDelete = () => {
    close();
    onDelete();
  };

  if (isDeleting) {
    return (
      <Dialog
        ref={dialogRef}
        className="car-dialog"
        title={t.deleteCarQuestion(getCarName(car, t))}
        onClose={onClose}
      >
        <p className="car-dialog-text">{t.deleteCarWarning}</p>
        <div className="dialog-actions">
          {/* Takes the focus from the button that was here before */}
          <button type="button" className="departure-button" autoFocus onClick={close}>
            {t.cancel}
          </button>
          <button
            type="button"
            className="departure-button departure-button--danger"
            onClick={handleDelete}
          >
            {t.delete}
          </button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog ref={dialogRef} className="car-dialog" title={t.editCar} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <label className="field-label" htmlFor={`${id}-name`}>
          {t.carName}
        </label>
        <input
          id={`${id}-name`}
          className="text-input"
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_CAR_NAME_LENGTH}
          placeholder={t.defaultCarName(car.id)}
          value={name}
          aria-invalid={isTaken}
          aria-describedby={`${id}-hint`}
          onChange={(e) => setName(e.target.value)}
        />
        <p
          id={`${id}-hint`}
          className="departure-hint departure-hint--warning"
          aria-live="polite"
        >
          {isTaken && t.carNameTaken(getCarName(editedCar, t))}
        </p>
        <div className="dialog-actions">
          <button type="button" className="departure-button" onClick={close}>
            {t.cancel}
          </button>
          <button
            type="submit"
            className="departure-button departure-button--active"
            disabled={isTaken}
          >
            {t.done}
          </button>
        </div>
      </form>
      {cars.length > 1 && (
        <button type="button" className="delete-car-button" onClick={() => setIsDeleting(true)}>
          {t.deleteCar}
        </button>
      )}
    </Dialog>
  );
};

export default EditCarDialog;
