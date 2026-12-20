import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommentDeleteModal from '@/modules/admin/pages/CommentManagementPage/components/CommentDeleteModal';
import * as adminCommunityApi from '@/modules/admin/services/adminCommunityApi';
import { useLang, LANGS } from '../../../../utils/i18n';

vi.mock('@/modules/admin/services/adminCommunityApi', () => ({
  deleteAdminComment: vi.fn(),
}));

describe('CommentDeleteModal', () => {
  const sampleComment = { id: 310, content: 'Spam link' };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false or comment is null', () => {
    const { container, rerender } = render(
      <CommentDeleteModal
        isOpen={false}
        comment={sampleComment}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <CommentDeleteModal
        isOpen
        comment={null}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  describe.each(LANGS)('i18n and interactions [%s]', (lng) => {
    beforeEach(async () => {
      await useLang(lng);
    });

    it('requires deletion reason before calling deleteAdminComment', async () => {
      const user = userEvent.setup();
      render(
        <CommentDeleteModal
          isOpen
          comment={sampleComment}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );

      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xác nhận xóa' : 'Confirm Delete',
        })
      );

      expect(
        await screen.findByText(
          lng === 'vi'
            ? 'Vui lòng nhập lý do xóa bình luận'
            : 'Please enter a reason for deleting this comment'
        )
      ).toBeInTheDocument();
      expect(adminCommunityApi.deleteAdminComment).not.toHaveBeenCalled();
    });

    it('submits deletion reason and calls onSuccess when delete succeeds', async () => {
      const user = userEvent.setup();
      const onSuccess = vi.fn();
      adminCommunityApi.deleteAdminComment.mockResolvedValueOnce({});

      render(
        <CommentDeleteModal
          isOpen
          comment={sampleComment}
          onClose={vi.fn()}
          onSuccess={onSuccess}
        />
      );

      await user.type(screen.getByRole('textbox'), 'Policy violation');
      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xác nhận xóa' : 'Confirm Delete',
        })
      );

      await waitFor(() => {
        expect(adminCommunityApi.deleteAdminComment).toHaveBeenCalledWith(310, 'Policy violation');
        expect(onSuccess).toHaveBeenCalledTimes(1);
      });
    });

    it('displays error message when deleteAdminComment fails', async () => {
      const user = userEvent.setup();
      adminCommunityApi.deleteAdminComment.mockRejectedValueOnce(new Error('Delete failed'));

      render(
        <CommentDeleteModal
          isOpen
          comment={sampleComment}
          onClose={vi.fn()}
          onSuccess={vi.fn()}
        />
      );

      await user.type(screen.getByRole('textbox'), 'Policy violation');
      await user.click(
        screen.getByRole('button', {
          name: lng === 'vi' ? 'Xác nhận xóa' : 'Confirm Delete',
        })
      );

      expect(await screen.findByText('Delete failed')).toBeInTheDocument();
    });
  });
});
