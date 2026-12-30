import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import TaskRow from './src/components/TaskRow';
import {
  MAX_TITLE_LENGTH,
  deleteTask,
  initDb,
  insertTask,
  loadTasks,
  updateTask,
} from './src/db/tasksDb';

function messageOf(err) {
  if (!err) {
    return 'Có lỗi không xác định.';
  }
  return err.message || String(err);
}

const FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'active', label: 'Chưa xong' },
  { key: 'done', label: 'Đã xong' },
];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [ready, setReady] = useState(false);

  const queryRef = useRef('');
  const mountedRef = useRef(true);

  // Đọc lại danh sách từ SQLite sau mỗi thao tác (không giữ mảng tạm trong RAM).
  const reload = useCallback(async (kw) => {
    const keyword = kw === undefined ? queryRef.current : kw;
    try {
      const rows = await loadTasks(keyword);
      setTasks(rows);
      setError('');
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  // Mở CSDL + tạo bảng rồi tải danh sách lần đầu.
  useEffect(() => {
    mountedRef.current = true;

    (async () => {
      try {
        await initDb();
        const rows = await loadTasks('');
        if (!mountedRef.current) {
          return;
        }
        setTasks(rows);
      } catch (err) {
        if (mountedRef.current) {
          setError(messageOf(err));
        }
      } finally {
        if (mountedRef.current) {
          setReady(true);
          setLoading(false);
        }
      }
    })();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Tìm kiếm: chờ 250ms sau khi ngừng gõ rồi truy vấn SQLite bằng LIKE.
  useEffect(() => {
    queryRef.current = query;
    if (!ready) {
      return undefined;
    }
    const timer = setTimeout(() => {
      reload(query);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, ready, reload]);

  const visible = useMemo(() => {
    if (filter === 'active') {
      return tasks.filter((t) => t.completed !== 1);
    }
    if (filter === 'done') {
      return tasks.filter((t) => t.completed === 1);
    }
    return tasks;
  }, [tasks, filter]);

  const doneCount = useMemo(() => tasks.filter((t) => t.completed === 1).length, [tasks]);

  const handleSave = async () => {
    if (busy) {
      return;
    }
    const text = title.trim();
    if (!text) {
      setError('Vui lòng nhập tên công việc trước khi lưu.');
      return;
    }
    if (text.length > MAX_TITLE_LENGTH) {
      setError('Tên công việc tối đa ' + MAX_TITLE_LENGTH + ' ký tự.');
      return;
    }

    setBusy(true);
    try {
      if (editingId == null) {
        await insertTask(text);
      } else {
        await updateTask(editingId, { title: text });
      }
      setTitle('');
      setEditingId(null);
      await reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (task) => {
    try {
      await updateTask(task.id, { completed: task.completed === 1 ? 0 : 1 });
      await reload();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  const handleEdit = (task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setError('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setError('');
  };

  const handleDelete = (task) => {
    const doDelete = async () => {
      try {
        await deleteTask(task.id);
        if (editingId === task.id) {
          setEditingId(null);
          setTitle('');
        }
        await reload();
      } catch (err) {
        setError(messageOf(err));
      }
    };

    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' && window.confirm('Xóa công việc "' + task.title + '" ?');
      if (ok) {
        doDelete();
      }
      return;
    }

    Alert.alert('Xóa công việc', 'Bạn có chắc muốn xóa "' + task.title + '" ?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: doDelete },
    ]);
  };

  const header = (
    <View>
      <Text style={styles.heading}>Công việc của tôi</Text>
      <Text style={styles.sub}>Lưu bằng SQLite trên thiết bị — tắt mở lại vẫn còn.</Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => setError('')} hitSlop={8}>
            <Text style={styles.errorClose}>Ẩn</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.form}>
        <Text style={styles.label}>
          {editingId == null ? 'Thêm công việc' : 'Sửa công việc #' + editingId}
        </Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ví dụ: Làm bài TH03"
            placeholderTextColor="#b3a99b"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            onSubmitEditing={handleSave}
            returnKeyType="done"
            editable={!busy}
          />
          <Pressable
            onPress={handleSave}
            disabled={busy}
            style={[styles.primaryBtn, busy && styles.btnDisabled]}
          >
            <Text style={styles.primaryBtnText}>{editingId == null ? 'Thêm' : 'Lưu'}</Text>
          </Pressable>
        </View>
        {editingId != null ? (
          <Pressable onPress={handleCancelEdit} hitSlop={6}>
            <Text style={styles.cancelText}>Hủy sửa</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm theo tên công việc..."
          placeholderTextColor="#b3a99b"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <Text style={styles.clearText}>Xóa</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.stats}>{tasks.length} công việc · {doneCount} đã xong</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#faf6f0" />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#e0703a" />
          <Text style={styles.loadingText}>Đang mở cơ sở dữ liệu...</Text>
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TaskRow
              task={item}
              isEditing={editingId === item.id}
              onToggle={handleToggle}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>
                {query.trim() || filter !== 'all'
                  ? 'Không tìm thấy công việc nào phù hợp.'
                  : 'Chưa có công việc nào.'}
              </Text>
              <Text style={styles.emptyHint}>
                {query.trim() || filter !== 'all'
                  ? 'Thử từ khóa khác hoặc chọn "Tất cả".'
                  : 'Nhập tên công việc ở trên rồi bấm Thêm.'}
              </Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#faf6f0',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#8c8377',
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  heading: {
    marginTop: 16,
    fontSize: 24,
    fontWeight: '800',
    color: '#2b2622',
  },
  sub: {
    marginTop: 4,
    marginBottom: 14,
    fontSize: 13,
    color: '#8c8377',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdecea',
    borderColor: '#f2b8b0',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    color: '#a03a2d',
    fontSize: 13,
    lineHeight: 18,
  },
  errorClose: {
    marginLeft: 10,
    color: '#a03a2d',
    fontWeight: '700',
    fontSize: 13,
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ece6dc',
    padding: 12,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5a5045',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#d9d0c2',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#2b2622',
    backgroundColor: '#fffdfa',
  },
  primaryBtn: {
    marginLeft: 8,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#e0703a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  cancelText: {
    marginTop: 8,
    color: '#8c8377',
    fontSize: 13,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderWidth: 1,
    borderColor: '#d9d0c2',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#2b2622',
  },
  clearText: {
    marginLeft: 8,
    color: '#e0703a',
    fontSize: 13,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#d9d0c2',
    backgroundColor: '#ffffff',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#fbe6db',
    borderColor: '#e0703a',
  },
  chipText: {
    fontSize: 13,
    color: '#6b6153',
  },
  chipTextActive: {
    color: '#c0562a',
    fontWeight: '700',
  },
  stats: {
    fontSize: 12,
    color: '#9b9287',
    marginBottom: 10,
  },
  empty: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b6153',
    textAlign: 'center',
  },
  emptyHint: {
    marginTop: 6,
    fontSize: 13,
    color: '#9b9287',
    textAlign: 'center',
  },
});
