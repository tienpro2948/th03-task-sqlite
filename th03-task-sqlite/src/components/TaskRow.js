import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

function formatDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) {
    return '';
  }
  const pad = (n) => String(n).padStart(2, '0');
  return (
    pad(d.getDate()) +
    '/' +
    pad(d.getMonth() + 1) +
    '/' +
    d.getFullYear() +
    ' ' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  );
}

// Một dòng công việc: nút đánh dấu hoàn thành, tiêu đề, ngày tạo, nút Sửa / Xóa.
export default function TaskRow({ task, isEditing, onToggle, onEdit, onDelete }) {
  const done = task.completed === 1;

  return (
    <View style={[styles.row, isEditing && styles.rowEditing]}>
      <Pressable
        onPress={() => onToggle(task)}
        hitSlop={8}
        style={[styles.checkbox, done && styles.checkboxDone]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'}
      >
        <Text style={styles.checkboxMark}>{done ? '✓' : ''}</Text>
      </Pressable>

      <View style={styles.body}>
        <Text style={[styles.title, done && styles.titleDone]} numberOfLines={3}>
          {task.title}
        </Text>
        <Text style={styles.meta}>
          {formatDate(task.created_at)} · {done ? 'Đã xong' : 'Chưa xong'}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => onEdit(task)} hitSlop={6} style={styles.actionBtn}>
          <Text style={styles.editText}>Sửa</Text>
        </Pressable>
        <Pressable onPress={() => onDelete(task)} hitSlop={6} style={styles.actionBtn}>
          <Text style={styles.deleteText}>Xóa</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ece6dc',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  rowEditing: {
    borderColor: '#e0703a',
    backgroundColor: '#fff7f2',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#c9bfae',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
    backgroundColor: '#ffffff',
  },
  checkboxDone: {
    backgroundColor: '#e0703a',
    borderColor: '#e0703a',
  },
  checkboxMark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },
  body: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 16,
    color: '#2b2622',
    fontWeight: '600',
    lineHeight: 22,
  },
  titleDone: {
    color: '#9b9287',
    textDecorationLine: 'line-through',
  },
  meta: {
    marginTop: 4,
    fontSize: 12,
    color: '#9b9287',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  editText: {
    fontSize: 13,
    color: '#e0703a',
    fontWeight: '600',
  },
  deleteText: {
    fontSize: 13,
    color: '#c0392b',
    fontWeight: '600',
  },
});
