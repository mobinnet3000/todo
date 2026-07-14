from rest_framework import serializers
from .models import Todo, Category
from django.contrib.auth.models import User
import jdatetime

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']

class CategorySerializer(serializers.ModelSerializer):
    todo_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'description', 'todo_count']

    def get_todo_count(self, obj):
        return obj.todos.count()

class TodoSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    category_name = serializers.ReadOnlyField(source='category.name')
    jalali_due_date = serializers.SerializerMethodField()
    jalali_created_at = serializers.SerializerMethodField()
    priority_label = serializers.SerializerMethodField()
    status_label = serializers.SerializerMethodField()

    class Meta:
        model = Todo
        fields = [
            'id', 'title', 'description', 'is_completed', 'priority', 
            'priority_label', 'status', 'status_label', 'due_date', 
            'jalali_due_date', 'jalali_created_at',
            'created_at', 'updated_at', 'user', 
            'category', 'category_name'
        ]
        read_only_fields = ['user', 'created_at', 'updated_at']

    def get_jalali_due_date(self, obj):
        if obj.due_date:
            return jdatetime.date.fromgregorian(date=obj.due_date.date()).strftime('%Y/%m/%d')
        return None

    def get_jalali_created_at(self, obj):
        return jdatetime.datetime.fromgregorian(datetime=obj.created_at).strftime('%Y/%m/%d - %H:%M')

    def get_priority_label(self, obj):
        labels = {1: 'کم', 2: 'متوسط', 3: 'زیاد', 4: 'فوری'}
        return labels.get(obj.priority, '')

    def get_status_label(self, obj):
        labels = {
            'PENDING': 'در انتظار',
            'IN_PROGRESS': 'در حال انجام',
            'COMPLETED': 'انجام شده',
            'CANCELLED': 'لغو شده'
        }
        return labels.get(obj.status, '')

    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)
