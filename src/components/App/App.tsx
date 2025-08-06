import ErrorMessage from "../ErrorMessage/ErrorMessage";
import Loader from "../Loader/Loader";
import css from "./App.module.css";
import { useState } from "react";
import {
  useQuery,
  keepPreviousData,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import NoteList from "../NoteList/NoteList";
import Pagination from "../Pagination/Pagination";
import { fetchNotes, createNote, deleteNote } from "../../services/noteService";
import SearchBox from "../SearchBox/SearchBox";
import { useDebouncedCallback } from "use-debounce";
import Modal from "../Modal/Modal";
import { NoteCreatePayload } from "../../types/note";
import NoteForm from "../NoteForm/NoteForm";

function App() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1); // Скидаємо сторінку при новому пошуку
  }, 500);

  const handleSearchChange = (value: string) => {
    setInputValue(value);
    debouncedSearch(value);
  };

  const perPage = 12;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["notes", search, page],
    queryFn: () => fetchNotes(page, perPage, search),
    placeholderData: keepPreviousData,
  });

  const totalPages = data?.totalPages ?? 0;

  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data: NoteCreatePayload) => createNote(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      setIsModalOpen(!isModalOpen);
    },
    onError: (error) => {
      console.error("Create note error:", error);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteNote(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (error) => {
      console.error("Delete note error:", error);
    },
  });

  // Створення
  const handleCreate = (formData: NoteCreatePayload) => {
    createMutation.mutate(formData);
  };

  // Видалення
  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  return (
    <div className={css.app}>
      <header className={css.toolbar}>
        <SearchBox value={inputValue} onChange={handleSearchChange} />
        {totalPages > 1 && (
          <Pagination
            pageCount={totalPages}
            onPageChange={(selected) => setPage(selected + 1)}
            forcePage={page - 1}
          />
        )}
        <button
          className={css.button}
          onClick={() => {
            setIsModalOpen(!isModalOpen);
          }}
        >
          Create note +
        </button>
      </header>
      {isLoading && <Loader />}
      {isError && <ErrorMessage />}
      {data && data?.notes.length >= 1 && (
        <NoteList items={data.notes} onDelete={handleDelete} />
      )}
      {isModalOpen && (
        <Modal
          onClose={() => {
            setIsModalOpen(!isModalOpen);
          }}
        >
          <NoteForm
            onCreate={handleCreate}
            onCancel={() => {
              setIsModalOpen(!isModalOpen);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

export default App;
